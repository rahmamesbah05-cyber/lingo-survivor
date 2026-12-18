import React, { useState } from 'react';

export default function App() {
  const [screen, setScreen] = useState('home');
  const [playerName, setPlayerName] = useState('');
  const [roomCode, setRoomCode] = useState('');

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700;800&family=Inter:wght@400;500;600;700;800&display=swap');

        * { box-sizing: border-box; margin: 0; padding: 0; }

        body {
          background: #071712;
          color: #f5f0df;
          font-family: 'Inter', sans-serif;
        }

        .game {
          min-height: 100vh;
          position: relative;
          overflow: hidden;
          background:
            linear-gradient(90deg, rgba(3,16,12,.96), rgba(3,16,12,.72), rgba(3,16,12,.4)),
            linear-gradient(0deg, #071712 0%, transparent 75%),
            url('https://images.unsplash.com/photo-1516026672322-bc52d61a55d5?auto=format&fit=crop&w=2000&q=85')
            center/cover fixed;
        }

        .nav {
          height: 85px;
          padding: 0 7%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid #ffffff20;
        }

        .brand {
          font-family: 'Cinzel', serif;
          font-size: 21px;
          letter-spacing: 3px;
          color: #d6bd78;
          font-weight: 700;
        }

        .club {
          font-size: 11px;
          letter-spacing: 3px;
          color: #d5d1bd;
        }

        .content {
          min-height: calc(100vh - 85px);
          display: flex;
          align-items: center;
          padding: 65px 10%;
        }

        .hero { max-width: 680px; }

        .eyebrow {
          color: #d6bd78;
          letter-spacing: 5px;
          font-size: 11px;
          font-weight: 700;
          margin-bottom: 24px;
        }

        h1 {
          font-family: 'Cinzel', serif;
          font-size: clamp(45px, 8vw, 88px);
          line-height: 1.05;
          letter-spacing: 2px;
          color: #f5f0df;
          text-shadow: 0 5px 30px #000;
        }

        h1 span { color: #d6bd78; }

        .subtitle {
          margin-top: 22px;
          color: #c4c9bd;
          font-size: 16px;
          line-height: 1.8;
          max-width: 480px;
        }

        .buttons {
          display: flex;
          flex-wrap: wrap;
          gap: 14px;
          margin-top: 38px;
        }

        button {
          border: 1px solid #d6bd78;
          padding: 16px 27px;
          font-size: 12px;
          letter-spacing: 2px;
          font-weight: 800;
          cursor: pointer;
          transition: .25s;
        }

        .primary {
          background: #c6a95e;
          color: #102018;
        }

        .primary:hover { background: #ead394; }

        .secondary {
          background: #ffffff08;
          color: #f5f0df;
        }

        .secondary:hover { background: #ffffff20; }

        .panel {
          width: 100%;
          max-width: 440px;
          padding: 35px;
          background: #091c16ee;
          border: 1px solid #c6a95e66;
          box-shadow: 0 20px 70px #0008;
        }

        .panel h2 {
          font-family: 'Cinzel', serif;
          color: #d6bd78;
          font-size: 25px;
          margin-bottom: 12px;
        }

        .panel p {
          color: #b7c0b7;
          font-size: 13px;
          line-height: 1.7;
          margin-bottom: 24px;
        }

        .panel input {
          width: 100%;
          padding: 15px;
          margin-bottom: 14px;
          background: #ffffff0c;
          border: 1px solid #ffffff35;
          color: white;
          outline: none;
          font-size: 14px;
        }

        .panel input:focus { border-color: #d6bd78; }

        .panel button { width: 100%; margin-top: 8px; }

        .back {
          display: block;
          margin-top: 20px;
          background: transparent;
          border: none;
          color: #d6bd78;
          padding: 8px;
          width: 100%;
        }
.footer {
          position: absolute;
          bottom: 22px;
          left: 0;
          right: 0;
          text-align: center;
          color: #a8b2a8;
          font-size: 10px;
          letter-spacing: 3px;
        }

        @media(max-width:600px) {
          .nav { padding: 0 6%; height: 70px; }
          .brand { font-size: 16px; }
          .club { font-size: 9px; }
          .content { padding: 55px 7%; }
          .panel { padding: 25px; }
          .subtitle { font-size: 14px; }
          .footer { font-size: 8px; }
        }
      `}</style>

      <main className="game">
        <header className="nav">
          <div className="brand">LINGO SURVIVOR</div>
          <div className="club">LINGO CLUB</div>
        </header>

        <section className="content">
          {screen === 'home' && (
            <div className="hero">
              <div className="eyebrow">THE ULTIMATE SURVIVAL CHALLENGE</div>
              <h1>THINK FAST.<br />
                <span>SURVIVE</span><br />TOGETHER.
              </h1>
              <p className="subtitle">
                One island. Many challenges. One chance to survive.
                Work together, use your English, and prove your team
                has what it takes.
              </p>
              <div className="buttons">
                <button className="primary"
                  onClick={() => setScreen('create')}>
                  CREATE GAME
                </button>
                <button className="secondary"
                  onClick={() => setScreen('join')}>
                  JOIN GAME
                </button>
              </div>
            </div>
          )}

          {screen === 'create' && (
            <div className="panel">
              <h2>Create Your Game</h2>
              <p>Enter your name to begin your survival adventure.</p>
              <input
                placeholder="Your name"
                value={playerName}
                onChange={e => setPlayerName(e.target.value)}
              />
              <button className="primary"
                onClick={() => alert('Game creation will be connected to Firebase in the next step.')}
                disabled={!playerName.trim()}>
                CONTINUE
              </button>
              <button className="back" onClick={() => setScreen('home')}>
                ← BACK
              </button>
            </div>
          )}

          {screen === 'join' && (
            <div className="panel">
              <h2>Join a Game</h2>
              <p>Enter your name and the room code given by your Game Master.</p>
              <input
                placeholder="Your name"
                value={playerName}
                onChange={e => setPlayerName(e.target.value)}
              />
              <input
                placeholder="Room code"
                value={roomCode}
                onChange={e => setRoomCode(e.target.value)}
              />
              <button className="primary"
                onClick={() => alert('Joining a multiplayer room will be connected to Firebase in the next step.')}
                disabled={!playerName.trim() || !roomCode.trim()}>
                JOIN THE ADVENTURE
              </button>
              <button className="back" onClick={() => setScreen('home')}>
                ← BACK
              </button>
            </div>
          )}
        </section>

        <footer className="footer">
          AN ADVENTURE BY LINGO CLUB
        </footer>
      </main>
    </>
  );
}
