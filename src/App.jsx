
import React, { useState, useEffect } from 'react';

import {
  auth,
  db,
  googleProvider,
  signInWithPopup,
  signInAnonymously
} from './firebase';

import { signOut } from 'firebase/auth';

import {
  doc,
  getDoc,
  setDoc,
  collection,
  onSnapshot,
  serverTimestamp
} from 'firebase/firestore';

const TEACHER_EMAIL = 'rahmamesbah05@gmail.com';

export default function App() {
  const [screen, setScreen] = useState('home');
  const [name, setName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [players, setPlayers] = useState([]);
  const [role, setRole] = useState('');
  const [busy, setBusy] = useState(false);

  async function teacherLogin() {
    try {
      setBusy(true);

      const result = await signInWithPopup(auth, googleProvider);

      if (result.user.email !== TEACHER_EMAIL) {
        await signOut(auth);
        alert('This Google account is not authorized as teacher.');
        return;
      }

      setRole('teacher');
      setScreen('create');
    } catch (error) {
      alert(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function createGame() {
    if (!name.trim()) {
      return alert('Enter your name.');
    }

    try {
      setBusy(true);

      if (auth.currentUser?.email !== TEACHER_EMAIL) {
        await teacherLogin();
        return;
      }

      let code;
      let roomRef;
      let exists = true;

      while (exists) {
        code = Math.random().toString(36).substring(2, 8).toUpperCase();
        roomRef = doc(db, 'rooms', code);
        const existing = await getDoc(roomRef);
        exists = existing.exists();
      }

      await setDoc(roomRef, {
        roomCode: code,
        teacherUid: auth.currentUser.uid,
        teacherEmail: auth.currentUser.email,
        teacherName: name.trim(),
        status: 'waiting',
        createdAt: serverTimestamp()
      });

      setRoomCode(code);
      setRole('teacher');
      setScreen('lobby');

    } catch (error) {
      alert('Could not create room: ' + error.message);
    } finally {
      setBusy(false);
    }
  }

  async function joinGame() {
    if (!name.trim() || !roomCode.trim()) {
      return alert('Enter your name and room code.');
    }

    try {
      setBusy(true);

      let user = auth.currentUser;

      if (!user || !user.isAnonymous) {
        const result = await signInAnonymously(auth);
        user = result.user;
      }

      const code = roomCode.trim().toUpperCase();
      const roomRef = doc(db, 'rooms', code);
      const room = await getDoc(roomRef);

      if (!room.exists()) {
        return alert('Room not found. Check the code.');
      }

      if (room.data().status !== 'waiting') {
        return alert('This game has already started.');
      }

      await setDoc(
        doc(db, 'rooms', code, 'players', user.uid),
        {
          uid: user.uid,
          name: name.trim(),
          joinedAt: serverTimestamp()
        }
      );

      setRoomCode(code);
      setRole('player');
      setScreen('lobby');

    } catch (error) {
      alert('Could not join room: ' + error.message);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (screen !== 'lobby' || !roomCode) return;

    const playersRef = collection(db, 'rooms', roomCode, 'players');

    const unsubscribe = onSnapshot(
      playersRef,
      snapshot => {
        setPlayers(snapshot.docs.map(item => item.data()));
      },
      error => {
        console.error(error);
        alert('Could not load players: ' + error.message);
      }
    );

    return () => unsubscribe();
  }, [screen, roomCode]);

  return (
    <main className="game">
      <style>{`
        * {
          box-sizing: border-box;
        }

        body {
          margin: 0;
          background: #071712;
          color: #f5f0df;
          font-family: Arial, sans-serif;
        }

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
            />

            <button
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

