import React, { useState } from 'react';
import './App.css'; // Import the separated CSS file

const App = () => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const sendMessage = async () => {
    if (!input.trim()) return;

    // Add user's message to the chat
    const newMessages = [...messages, { sender: 'user', text: input }];
    setMessages(newMessages);
    setInput('');
    setLoading(true);

    try {
      // Send request to our backend
      const response = await fetch('http://localhost:3000/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message: input }),
      });

      const data = await response.json();
      
      // If the backend sent an error or there's no reply, show it clearly
      if (!response.ok || data.error) {
        setMessages([...newMessages, { sender: 'bot', text: `Error: ${data.error || 'Server error'}` }]);
      } else {
        // Add the bot's reply to the chat
        setMessages([...newMessages, { sender: 'bot', text: data.reply }]);
      }
    } catch (error) {
      console.error('Error fetching chat:', error);
      setMessages([...newMessages, { sender: 'bot', text: 'Error connecting to server.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container">
      <h2 className="app-title">My Basic Chatbot</h2>
      
      {/* Chat Box */}
      <div className="chat-box">
        {messages.map((msg, index) => (
          <div
            key={index}
            className={`chat-message ${msg.sender === 'user' ? 'user-message' : 'bot-message'}`}
          >
            {msg.text}
          </div>
        ))}
        
        {/* Loading Chunk (shows while waiting for reply) */}
        {loading && (
          <div className="loading-message">
            ... thinking ...
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="input-area">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
          placeholder="Ask me something..."
          className="chat-input"
        />
        <button
          onClick={sendMessage}
          disabled={loading}
          className="chat-button"
        >
          Send
        </button>
      </div>
    </div>
  );
};

export default App;
