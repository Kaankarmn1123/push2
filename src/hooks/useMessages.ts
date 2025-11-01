// hooks/useMessages.ts
import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../services/supabaseClient';
import type { Channel, Message, Profile, Reaction } from '../types';
import { useAuth } from '../contexts/AuthContext';

export type UIMessage = Message & { status?: 'sending' | 'sent' | 'failed' };

export function useMessages(channel: Channel | null) {
  const { user, profile } = useAuth();
  const [messages, setMessages] = useState<UIMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<any>(null);

  // useRef, useEffect'in bağımlılık dizisinde olmadan en güncel 'messages' state'ine erişim sağlar.
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  const sendMessage = useCallback(async (content: string) => {
    if (!user || !profile || !channel) {
      throw new Error("User, profile, or channel not available.");
    }

    const tempId = `optimistic-${Date.now()}`;
    const optimisticMessage: UIMessage = {
      id: tempId,
      content: content,
      created_at: new Date().toISOString(),
      user_id: user.id,
      profiles: profile,
      reactions: [],
      status: 'sending',
      channel_id: channel.id,
    };

    setMessages(current => [...current, optimisticMessage]);

    const { data: insertedMessage, error: insertError } = await supabase
      .from('messages')
      .insert({ channel_id: channel.id, user_id: user.id, content: content })
      .select()
      .single();

    if (insertError) {
      console.error('Error sending message:', insertError);
      setMessages(current => current.map(m => m.id === tempId ? { ...m, status: 'failed' } : m));
    } else if (insertedMessage) {
        // Replace optimistic message with the real one from DB
        const finalMessage: UIMessage = {
            ...insertedMessage,
            profiles: profile, // We know the profile is ours
            reactions: [],
            status: 'sent',
        };
        setMessages(current => current.map(m => m.id === tempId ? finalMessage : m));
    }
  }, [user, profile, channel]);

  const optimisticUpdateReaction = useCallback((messageId: string, emoji: string) => {
      if (!user || !profile) return;
      
      setMessages(current => current.map(msg => {
          if (msg.id === messageId) {
              const existingReactionIndex = msg.reactions.findIndex(r => r.emoji === emoji && r.user_id === user.id);
              let newReactions = [...msg.reactions];
              if (existingReactionIndex !== -1) {
                  newReactions.splice(existingReactionIndex, 1);
              } else {
                  const tempReaction: Reaction = {
                      id: `optimistic-${Date.now()}`,
                      message_id: messageId,
                      user_id: user.id,
                      emoji,
                      profiles: { id: user.id, username: profile.username },
                      created_at: new Date().toISOString()
                  };
                  newReactions.push(tempReaction);
              }
              return { ...msg, reactions: newReactions };
          }
          return msg;
      }));
  }, [user, profile]);


  useEffect(() => {
    if (!channel || channel.type !== 'text') {
      setMessages([]);
      setLoading(false);
      return;
    }

    const fetchInitialData = async () => {
      setLoading(true);
      setError(null);
      
      const { data: messagesData, error: messagesError } = await supabase
        .from('messages')
        .select(`*`)
        .eq('channel_id', channel.id)
        .order('created_at', { ascending: true });

      if (messagesError) {
        console.error('Error fetching messages:', messagesError);
        setError(messagesError);
        setLoading(false);
        return;
      }

      if (!messagesData || messagesData.length === 0) {
        setMessages([]);
        setLoading(false);
        return;
      }

      const userIds = [...new Set(messagesData.map(m => m.user_id))];
      const messageIds = messagesData.map(m => m.id);

      const [
        { data: profilesData, error: profilesError },
        { data: reactionsData, error: reactionsError }
      ] = await Promise.all([
        supabase.from('profiles').select('*').in('id', userIds),
        supabase.from('message_reactions').select(`*, profiles(id, username)`).in('message_id', messageIds)
      ]);
      
      if (profilesError) {
        console.error('Error fetching profiles:', profilesError);
        setError(profilesError);
        setLoading(false);
        return;
      }
      if (reactionsError) {
        console.warn('Error fetching reactions:', reactionsError);
      }

      const profilesById = new Map<string, Profile>();
      if (profilesData) {
        for (const p of profilesData) {
          profilesById.set(p.id, p as Profile);
        }
      }
      
      const reactionsByMessageId = new Map<string, Reaction[]>();
      if (reactionsData) {
        for (const reaction of reactionsData) {
          const existing = reactionsByMessageId.get(reaction.message_id) || [];
          existing.push(reaction as Reaction);
          reactionsByMessageId.set(reaction.message_id, existing);
        }
      }
      
      const processedMessages: UIMessage[] = messagesData.map(message => ({
        ...message,
        profiles: profilesById.get(message.user_id) || null,
        reactions: reactionsByMessageId.get(message.id) || [],
        status: 'sent'
      }));
      
      setMessages(processedMessages);
      setLoading(false);
    };

    fetchInitialData();
  }, [channel]);

  useEffect(() => {
    if (!channel || channel.type !== 'text' || !user) return;
    
    const handleNewMessage = (payload: { new: Message }) => {
      const newMessage = payload.new;
      if (newMessage.user_id === user.id) return;

      const processMessage = async () => {
          const { data: authorProfile } = await supabase.from('profiles').select('*').eq('id', newMessage.user_id).single();
          setMessages(current => {
              if (!current.some(m => m.id === newMessage.id)) {
                  return [...current, { ...newMessage, profiles: authorProfile, reactions: [], status: 'sent' }];
              }
              return current;
          });
      };
      processMessage();
    };

    const handleNewReaction = (payload: { new: Reaction }) => {
        const newReaction = payload.new;
        
        supabase.from('profiles').select('id, username').eq('id', newReaction.user_id).single().then(({ data: profileData }) => {
            if(profileData) {
                (newReaction as any).profiles = profileData;
            }
            setMessages(current => current.map(msg => {
                if (msg.id === newReaction.message_id) {
                    const otherReactions = msg.reactions.filter(r => !(r.user_id === newReaction.user_id && r.emoji === newReaction.emoji));
                    return { ...msg, reactions: [...otherReactions, newReaction as Reaction] };
                }
                return msg;
            }));
        });
    };

    const handleDeleteReaction = (payload: { old: Partial<Reaction> & { message_id?: string, user_id?: string, emoji?: string } }) => {
        const oldReaction = payload.old;
        if (!oldReaction.message_id || !oldReaction.user_id || !oldReaction.emoji) return;

        setMessages(current => current.map(msg => {
            if (msg.id === oldReaction.message_id) {
                const newReactions = msg.reactions.filter(r => !(r.user_id === oldReaction.user_id && r.emoji === oldReaction.emoji));
                return { ...msg, reactions: newReactions };
            }
            return msg;
        }));
    };
    
    const messagesSubscription = supabase
      .channel('public:messages')
      .on(
        'postgres_changes', 
        { event: 'INSERT', schema: 'public', table: 'messages' }, 
        (payload: any) => {
            if (payload.new.channel_id === channel.id) {
                handleNewMessage(payload);
            }
        }
    ).subscribe();

    const reactionsSubscription = supabase
      .channel('public:message_reactions')
      .on(
        'postgres_changes', 
        { event: 'INSERT', schema: 'public', table: 'message_reactions' }, 
        (payload: any) => {
            // `messagesRef.current` kullanarak en güncel mesaj listesine bağımlılık olmadan eriş.
            if (messagesRef.current.some(msg => msg.id === payload.new.message_id)) {
                handleNewReaction(payload);
            }
        }
      )
      .on(
        'postgres_changes', 
        { event: 'DELETE', schema: 'public', table: 'message_reactions' }, 
        (payload: any) => {
            if (payload.old.message_id && messagesRef.current.some(msg => msg.id === payload.old.message_id)) {
                handleDeleteReaction(payload);
            }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(messagesSubscription);
      supabase.removeChannel(reactionsSubscription);
    };
  }, [channel, user]); // Performans için 'messages' bağımlılığı kaldırıldı.

  return { messages, loading, error, sendMessage, optimisticUpdateReaction };
}