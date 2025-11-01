import React, { useEffect, useRef, useState } from 'react';
import type { Channel } from '../types';
import { format, isSameDay, differenceInMinutes } from 'date-fns';
import MessageInput from './MessageInput';
import { useAuth } from '../contexts/AuthContext';
import { useMessages } from '../hooks/useMessages';
import Spinner from './Spinner';
import { tr } from '../constants/tr';
import { supabase } from '../services/supabaseClient';
import MessageReactions from './MessageReactions';
import EmojiPicker from './EmojiPicker';

const AddReactionIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM7 9a1 1 0 100-2 1 1 0 000 2zm7-1a1 1 0 11-2 0 1 1 0 012 0zm-.464 5.535a.75.75 0 01.088-1.058 5 5 0 00-6.248 0 .75.75 0 01-1.146.97A6.5 6.5 0 0110 12.5a6.5 6.5 0 015.606 3.005.75.75 0 01-1.058-.088z" clipRule="evenodd" />
    </svg>
);

interface MessageViewProps {
  channel: Channel;
}

const MessageView: React.FC<MessageViewProps> = ({ channel }) => {
  const { user, profile } = useAuth();
  const { messages, loading, error, sendMessage, optimisticUpdateReaction } = useMessages(channel);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [pickerMessageId, setPickerMessageId] = useState<string | null>(null);

  const lastMessageContent = messages.length > 0 ? messages[messages.length - 1]?.content : null;
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, lastMessageContent]);

  const handleReact = async (messageId: string, emoji: string) => {
    if (!user || !profile) return;
    
    // İyimser güncelleme
    optimisticUpdateReaction(messageId, emoji);

    const { data: existing } = await supabase.from('message_reactions')
      .select('id')
      .eq('message_id', messageId)
      .eq('user_id', user.id)
      .eq('emoji', emoji)
      .single();

    if (existing) {
      await supabase.from('message_reactions').delete().eq('id', existing.id);
    } else {
      await supabase.from('message_reactions').insert({ message_id: messageId, user_id: user.id, emoji });
    }
  };


  const renderContent = () => {
    if (loading) {
      return <div className="flex-grow flex items-center justify-center"><Spinner /></div>;
    }
    
    if (error) {
      return <div className="flex-grow flex items-center justify-center text-red-400">{tr.errorLoadingMessages}</div>;
    }
    
    if (messages.length === 0) {
        return (
            <div className="flex-grow flex flex-col items-start justify-end p-4">
                <div className="p-3 bg-slate-800 rounded-full mb-4">
                     <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20"><path d="M2 5a2 2 0 012-2h7a2 2 0 012 2v4a2 2 0 01-2 2H9l-3 3v-3H4a2 2 0 01-2-2V5z"></path><path d="M15 7v2a4 4 0 01-4 4H9.828l-1.766 1.767c.28.149.599.233.938.233h2l3 3v-3h1a2 2 0 002-2V9a2 2 0 00-2-2h-1z"></path></svg>
                </div>
                <h3 className="text-3xl font-bold text-white">{tr.welcomeToChannel.replace('{channelName}', channel.name)}</h3>
                <p className="text-slate-400">{tr.startOfChannel.replace('{channelName}', channel.name)}</p>
            </div>
        );
    }

    return (
        <div className="flex-grow p-4 overflow-y-auto">
            {messages.map((message, index) => {
                const prevMessage = messages[index - 1];
                const showAvatarAndName = 
                    !prevMessage || 
                    prevMessage.user_id !== message.user_id ||
                    differenceInMinutes(new Date(message.created_at), new Date(prevMessage.created_at)) > 5;

                const showDaySeparator = 
                    !prevMessage || 
                    !isSameDay(new Date(message.created_at), new Date(prevMessage.created_at));
                
                const messageOpacity = message.status === 'sending' ? 'opacity-50' : 'opacity-100';

                return (
                    <React.Fragment key={message.id}>
                        {showDaySeparator && (
                            <div className="relative my-4">
                                <hr className="border-slate-600"/>
                                <span className="absolute px-2 text-xs text-slate-400 bg-slate-700" style={{top: '50%', left: '50%', transform: 'translate(-50%, -50%)'}}>{format(new Date(message.created_at), 'd MMMM yyyy')}</span>
                            </div>
                        )}
                        <div className={`group relative py-1 hover:bg-slate-600/30 rounded-md transition-opacity ${messageOpacity}`}>
                            {showAvatarAndName ? (
                                <div className="flex items-start">
                                    <img
                                        src={message.profiles?.avatar_url || `https://robohash.org/${message.user_id}.png?set=set1&size=40x40`}
                                        alt={message.profiles?.username}
                                        className="w-10 h-10 ml-4 mr-4 rounded-full bg-slate-800"
                                    />
                                    <div>
                                        <div className="flex items-baseline">
                                            <p className="font-bold text-white mr-2">{message.profiles?.username || 'Bilinmeyen Kullanıcı'}</p>
                                            <p className="text-xs text-slate-400">{format(new Date(message.created_at), 'p')}</p>
                                        </div>
                                        <p className="text-slate-200 whitespace-pre-wrap">{message.content}</p>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex items-center ml-14 pl-4">
                                    <p className="text-slate-200 whitespace-pre-wrap">{message.content}</p>
                                </div>
                            )}

                             {message.status !== 'sending' && (
                                <div className="absolute top-0 right-4 -mt-3 flex items-center bg-slate-800 border border-slate-600 rounded-lg shadow-md opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button 
                                        onClick={() => setPickerMessageId(pickerMessageId === message.id ? null : message.id)}
                                        className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-700 rounded-md"
                                    >
                                        <AddReactionIcon />
                                    </button>
                                </div>
                             )}

                             {pickerMessageId === message.id && (
                                <div className="absolute top-0 right-14 -mt-1 z-20">
                                    <EmojiPicker 
                                        onEmojiSelect={(emoji: string) => {
                                            handleReact(message.id, emoji);
                                            setPickerMessageId(null);
                                        }}
                                        onClose={() => setPickerMessageId(null)}
                                    />
                                </div>
                            )}
                             {message.status === 'failed' && (
                                <span className="ml-14 pl-4 text-xs text-red-400">Gönderilemedi - Tekrar dene</span>
                            )}
                        </div>
                        {message.reactions && message.reactions.length > 0 && <MessageReactions messageId={message.id} reactions={message.reactions} onReact={handleReact} />}
                    </React.Fragment>
                )
            })}
            <div ref={messagesEndRef} />
        </div>
    );
  }

  return (
    <div className="flex flex-col flex-grow min-h-0 bg-slate-700">
      <div className="flex items-center p-4 font-bold border-b border-slate-900 shadow-md">
        <svg className="w-6 h-6 mr-2 text-slate-400" fill="currentColor" viewBox="0 0 20 20"><path d="M2 5a2 2 0 012-2h7a2 2 0 012 2v4a2 2 0 01-2 2H9l-3 3v-3H4a2 2 0 01-2-2V5z"></path></svg>
        <span className="truncate">{channel.name}</span>
      </div>
      {renderContent()}
      <MessageInput 
        channelName={channel.name} 
        sendMessage={sendMessage}
        />
    </div>
  );
};

export default MessageView;