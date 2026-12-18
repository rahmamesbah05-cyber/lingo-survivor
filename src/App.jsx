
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

      <section className="panel adventure-panel">

        <header className="brand">

          <div className="brand-mark">
            <span className="brand-compass">✥</span>
            <span className="brand-leaves">❧</span>
          </div>

          <p className="brand-kicker">
            THE ULTIMATE SURVIVAL CHALLENGE
          </p>

          <h1 className="brand-title">
            LINGO
          </h1>

          <h2 className="brand-subtitle">
            SURVIVOR
          </h2>

          <div className="brand-divider">
            <span>✦</span>
          </div>

          <p className="tagline">
            Think Fast. Speak Smart. Survive Together.
          </p>

        </header>

        {screen === 'home' && (
          <div className="screen-content">

            <p className="section-eyebrow">
              YOUR ADVENTURE BEGINS HERE
            </p>

            <button
              className="wood-button"
              onClick={teacherLogin}
              disabled={busy}
            >
              {busy ? 'PLEASE WAIT...' : '⚑  TEACHER: CREATE GAME'}
            </button>

            <button
              className="wood-button secondary"
              onClick={() => setScreen('join')}
            >
              ⚒  JOIN THE EXPEDITION
            </button>

          </div>
        )}

        {screen === 'create' && (
          <div className="screen-content">

            <p className="section-eyebrow">
              PREPARE YOUR EXPEDITION
            </p>

            <h2 className="screen-title">
              CREATE YOUR GAME
            </h2>

            <input
              placeholder="Teacher name"
              value={name}
              onChange={e => setName(e.target.value)}
            />

            <button
              className="wood-button"
              onClick={createGame}
              disabled={busy}
            >
              {busy ? 'CREATING...' : '⚑  CREATE ROOM'}
            </button>

            <button
              className="wood-button secondary"
              onClick={() => setScreen('home')}
            >
              BACK
            </button>

          </div>
        )}

        {screen === 'join' && (
          <div className="screen-content">

            <p className="section-eyebrow">
              A NEW JOURNEY AWAITS
            </p>

            <h2 className="screen-title">
              JOIN THE SURVIVAL
            </h2>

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
              className="wood-button"
              onClick={joinGame}
              disabled={busy}
            >
              {busy ? 'JOINING...' : '⚑  JOIN EXPEDITION'}
            </button>

            <button
              className="wood-button secondary"
              onClick={() => setScreen('home')}
            >
              BACK
            </button>

          </div>
        )}

        {screen === 'lobby' && (
          <div className="screen-content">

            <p className="section-eyebrow">
              THE EXPEDITION IS GATHERING
            </p>

            <h2 className="screen-title">
              SURVIVOR LOBBY
            </h2>

            <p className="muted">
              YOUR ROOM CODE
            </p>

            <div className="code">
              {roomCode}
            </div>

            <h3 className="players-title">
              SURVIVORS ({players.length})
            </h3>

            {players.length === 0 && (
              <p className="muted">
                Waiting for survivors to join...
              </p>
            )}

            {players.map((player, index) => (
              <div className="player" key={player.uid || index}>
                ⚑ {player.name}
              </div>
            ))}

            {role === 'teacher' && (
              <p className="muted">
                Waiting for survivors to join...
              </p>
            )}

          </div>
        )}

        <footer className="game-footer">
          <span>✦</span>
          LINGO CLUB
          <span>✦</span>
        </footer>

      </section>

    </main>
  );
}


