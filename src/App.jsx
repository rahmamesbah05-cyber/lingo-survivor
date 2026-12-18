.game {
          min-height: 100vh;
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 24px;
          background:
            radial-gradient(circle at top, #173c2d, #071712 65%);
        }

        .panel {
          width: 100%;
          max-width: 460px;
          padding: 35px 25px;
          text-align: center;
          background: rgba(13, 35, 27, 0.95);
          border: 1px solid #b99b55;
          border-radius: 18px;
          box-shadow: 0 15px 50px #0008;
        }

        h1 {
          color: #d7bd78;
          font-size: 34px;
          letter-spacing: 3px;
          margin-bottom: 8px;
        }

        h2 {
          color: #d7bd78;
          margin-bottom: 25px;
        }

        h3 {
          color: #d7bd78;
        }

        .tagline {
          color: #c4c9b9;
          margin-bottom: 30px;
        }

        input {
          display: block;
          width: 100%;
          padding: 15px;
          margin: 12px 0;
          border: 1px solid #607766;
          border-radius: 9px;
          background: #10271e;
          color: white;
          font-size: 16px;
          outline: none;
        }

        input:focus {
          border-color: #d7bd78;
        }

        button {
          width: 100%;
          padding: 15px;
          margin-top: 13px;
          border: none;
          border-radius: 9px;
          background: #c4a45b;
          color: #102016;
          font-size: 15px;
          font-weight: bold;
          cursor: pointer;
        }

        button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .secondary {
          background: transparent;
          border: 1px solid #c4a45b;
          color: #e6d6a8;
        }

        .code {
          font-size: 35px;
          letter-spacing: 8px;
          color: #e2c77e;
          padding: 18px;
          border: 1px dashed #c4a45b;
          border-radius: 10px;
          margin: 20px 0;
        }

        .player {
          padding: 13px;
          margin: 9px 0;
          background: #18382a;
          border: 1px solid #45624e;
          border-radius: 8px;
          text-align: left;
        }

        .muted {
          color: #b7c3b5;
          font-size: 14px;
        }
      `}</style>

      <section className="panel">

        {screen === 'home' && (
          <>
            <h1>LINGO</h1>
            <h2>SURVIVOR</h2>
            <p className="tagline">
              Think Fast. Speak Smart. Survive Together.
            </p>

            <button
              onClick={teacherLogin}
              disabled={busy}
            >
              {busy ? 'PLEASE WAIT...' : 'TEACHER: CREATE GAME'}
            </button>

            <button
              className="secondary"
              onClick={() => setScreen('join')}
            >
              JOIN GAME
            </button>
          </>
        )}

        {screen === 'create' && (
          <>
            <h2>CREATE YOUR GAME</h2>

            <input
              placeholder="Teacher name"
              value={name}
              onChange={e => setName(e.target.value)}
            />

            <button
              onClick={createGame}
              disabled={busy}
            >
              {busy ? 'CREATING...' : 'CREATE ROOM'}
            </button>

            <button
              className="secondary"
              onClick={() => setScreen('home')}
            >
              BACK
            </button>
          </>
        )}

        {screen === 'join' && (
          <>
            <h2>JOIN THE SURVIVAL</h2>

            <input
              placeholder="Your name"
              value={name}
              onChange={e => setName(e.target.value)}
            />

            <input
              placeholder="Room code"
              value={roomCode}
              onChange={e => setRoomCode(e.target.value.toUpperCase())}
            /><button
              onClick={joinGame}
              disabled={busy}
            >
              {busy ? 'JOINING...' : 'JOIN ROOM'}
            </button>

            <button
              className="secondary"
              onClick={() => setScreen('home')}
            >
              BACK
            </button>
          </>
        )}

        {screen === 'lobby' && (
          <>
            <h2>SURVIVOR LOBBY</h2>

            <p className="muted">YOUR ROOM CODE</p>
            <div className="code">{roomCode}</div>

            <h3>Players ({players.length})</h3>

            {players.length === 0 && (
              <p className="muted">
                Waiting for survivors to join...
              </p>
            )}

            {players.map((player, index) => (
              <div className="player" key={player.uid || index}>
                {player.name}
              </div>
            ))}

            {role === 'teacher' && (
              <p className="muted">
                Waiting for survivors to join...
              </p>
            )}
          </>
        )}

      </section>
    </main>
  );
}
