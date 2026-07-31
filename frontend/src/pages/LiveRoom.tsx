import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '../store/authStore';

const LiveRoom = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  
  const [messages, setMessages] = useState<{ sender: string, text: string }[]>([]);
  const [chatInput, setChatInput] = useState('');
  const socketRef = useRef<Socket | null>(null);

  // WebRTC Skeleton Refs
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    // Connect to Socket.io server
    socketRef.current = io('http://localhost:3000');

    if (id && user) {
      socketRef.current.emit('join-room', id, user.id);
    }

    socketRef.current.on('receive-message', (message: { sender: string, text: string }) => {
      setMessages((prev) => [...prev, message]);
    });

    socketRef.current.on('user-connected', (userId: string) => {
      console.log('User connected to room:', userId);
      // Initiate WebRTC peer connection here for new user
    });

    // Mock accessing local media for skeleton
    navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      .then((stream) => {
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
      })
      .catch((err) => console.error('Failed to get local stream', err));

    return () => {
      socketRef.current?.disconnect();
    };
  }, [id, user]);

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !socketRef.current) return;

    const message = { sender: user?.name || 'Anonymous', text: chatInput };
    socketRef.current.emit('send-message', id, message);
    setChatInput('');
  };

  return (
    <div className="flex h-screen bg-gray-900 text-white flex-col md:flex-row">
      {/* Video Area */}
      <div className="flex-1 p-4 flex flex-col relative">
        <div className="flex justify-between items-center mb-4">
          <button onClick={() => navigate('/calendar')} className="text-gray-400 hover:text-white">
            &larr; Leave Room
          </button>
          <span className="bg-red-600 px-3 py-1 rounded font-bold animate-pulse">LIVE</span>
        </div>
        
        <div className="flex-1 bg-black rounded-lg overflow-hidden relative flex items-center justify-center border border-gray-800">
          <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-contain" />
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <span className="text-gray-600">[ Remote WebRTC Video Stream ]</span>
          </div>
          
          {/* Local Video Mini */}
          <div className="absolute bottom-4 right-4 w-48 aspect-video bg-gray-800 rounded border-2 border-gray-700 overflow-hidden">
            <video ref={localVideoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
          </div>
        </div>
        
        {/* Controls */}
        <div className="h-16 mt-4 flex justify-center items-center gap-4">
          <button className="bg-gray-700 p-3 rounded-full hover:bg-gray-600">🎤</button>
          <button className="bg-gray-700 p-3 rounded-full hover:bg-gray-600">📹</button>
          <button className="bg-red-600 p-3 rounded-full hover:bg-red-700">📞</button>
        </div>
      </div>

      {/* Chat Area */}
      <div className="w-full md:w-80 bg-gray-800 flex flex-col border-l border-gray-700">
        <div className="p-4 border-b border-gray-700 font-bold">
          Live Chat
        </div>
        
        <div className="flex-1 p-4 overflow-y-auto space-y-4">
          {messages.map((msg, idx) => (
            <div key={idx} className="text-sm">
              <span className="font-bold text-blue-400">{msg.sender}: </span>
              <span>{msg.text}</span>
            </div>
          ))}
        </div>
        
        <form onSubmit={sendMessage} className="p-4 border-t border-gray-700 flex">
          <input
            type="text"
            className="flex-1 bg-gray-700 text-white rounded-l px-3 py-2 outline-none"
            placeholder="Type a message..."
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
          />
          <button type="submit" className="bg-blue-600 px-4 rounded-r hover:bg-blue-700">
            Send
          </button>
        </form>
      </div>
    </div>
  );
};

export default LiveRoom;
