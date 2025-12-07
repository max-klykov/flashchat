import { useState } from 'react';
import Landing from './components/Landing';
import ChatRoom from './components/ChatRoom';

function App() {
  const [currentView, setCurrentView] = useState('landing');
  const [username, setUsername] = useState('');
  const [chatId, setChatId] = useState('');

  const handleJoin = (name, id) => {
    setUsername(name);
    setChatId(id);
    setCurrentView('chat');
  };

  const handleLeave = () => {
    setCurrentView('landing');
    setUsername('');
    setChatId('');
  };

  return (
    <>
      {currentView === 'landing' ? (
        <Landing onJoin={handleJoin} />
      ) : (
        <ChatRoom 
          username={username} 
          chatId={chatId} 
          onLeave={handleLeave} 
        />
      )}
    </>
  );
}

export default App;