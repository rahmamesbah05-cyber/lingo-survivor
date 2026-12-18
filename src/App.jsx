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
