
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
  updateDoc,
  collection,
  onSnapshot,
  serverTimestamp,
  runTransaction
} from 'firebase/firestore';

const TEACHER_EMAIL = 'rahmamesbah05@gmail.com';

const TEAMS = [
  { id: 'wolf', name: 'Wolf Tribe', symbol: '🐺' },
  { id: 'eagle', name: 'Eagle Tribe', symbol: '🦅' },
  { id: 'snake', name: 'Snake Tribe', symbol: '🐍' },
  { id: 'lion', name: 'Lion Tribe', symbol: '🦁' }
];

export default function App() {
  const [screen, setScreen] = useState('home');
  const [name, setName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [players, setPlayers] = useState([]);
  const [roomData, setRoomData] = useState(null);
  const [role, setRole] = useState('');
  const [myTeam, setMyTeam] = useState('');
  const [busy, setBusy] = useState(false);

  async function teacherLogin() {
    try {
      setBusy(true);

      const result = await signInWithPopup(auth, googleProvider);

      if (
        result.user.email !== TEACHER_EMAIL ||
        !result.user.emailVerified
      ) {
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

    if (auth.currentUser?.email !== TEACHER_EMAIL) {
      return alert('Please sign in as teacher first.');
    }

    try {
      setBusy(true);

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
        playerCount: 0,
        teamCounts: {
          wolf: 0,
          eagle: 0,
          snake: 0,
          lion: 0
        },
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
      const playerRef = doc(db, 'rooms', code, 'players', user.uid);

      const assignedTeam = await runTransaction(db, async transaction => {
        const roomSnapshot = await transaction.get(roomRef);
        const playerSnapshot = await transaction.get(playerRef);

        if (!roomSnapshot.exists()) {
          throw new Error('Room not found. Check the code.');
        }

        const room = roomSnapshot.data();

        if (room.status !== 'waiting') {
          throw new Error('This game has already started.');
        }

        if (playerSnapshot.exists()) {
          return playerSnapshot.data().teamId;
        }

        const count = room.playerCount || 0;

        if (count >= 20) {
          throw new Error('The room is full. Maximum 20 players.');
        }

        const teamCounts = room.teamCounts || {
          wolf: 0,
          eagle: 0,
          snake: 0,
          lion: 0
        };

        const teamIndex = TEAMS.findIndex(
          team => teamCounts[team.id] < 5
        );

        if (teamIndex === -1) {
          throw new Error('All teams are full.');
        }

        const team = TEAMS[teamIndex];

        transaction.set(playerRef, {
          uid: user.uid,
          name: name.trim(),
          teamId: team.id,
          teamName: team.name,
          joinedAt: serverTimestamp()
        });

        transaction.update(roomRef, {
          playerCount: count + 1,
          teamCounts: {
            ...teamCounts,
            [team.id]: teamCounts[team.id] + 1
          }
        });

        return team.id;
      });

      setMyTeam(assignedTeam);
      setRoomCode(code);
      setRole('player');
      setScreen('lobby');

    } catch (error) {
      alert('Could not join room: ' + error.message);
    } finally {
      setBusy(false);
    }
  }

  async function startGame() {
    if (role !== 'teacher' || !roomCode) return;

    if (players.length !== 20) {
      return alert('You need exactly 20 players to start the game.');
    }

    try {
      setBusy(true);

      await updateDoc(doc(db, 'rooms', roomCode), {
        status: 'started',
        startedAt: serverTimestamp()
      });

    } catch (error) {
      alert('Could not start game: ' + error.message);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (screen !== 'lobby' || !roomCode) return;

    const roomRef = doc(db, 'rooms', roomCode);
    const playersRef = collection(db, 'rooms', roomCode, 'players');

    const unsubscribeRoom = onSnapshot(roomRef, snapshot => {
      if (!snapshot.exists()) return;

      const data = snapshot.data();
      setRoomData(data);

      if (data.status === 'started') {
        setScreen('island');
      }
    });

    const unsubscribePlayers = onSnapshot(
      playersRef,
      snapshot => {
        const list = snapshot.docs.map(item => item.data());
        setPlayers(list);

        const me = list.find(
          player => player.uid === auth.currentUser?.uid
        );

        if (me) setMyTeam(me.teamId);
      },
      error => {
        alert('Could not load players: ' + error.message);
      }
    );

    return () => {
      unsubscribeRoom();
      unsubscribePlayers();
    };
  }, [screen, roomCode]);

  return (
    <main className="game">
      <div className="adventure-scene">

        <header className="brand">
          <div className="brand-emblem">
            <span>✥</span>
          </div>

          <p className="brand-kicker">
            THE ULTIMATE ADVENTURE
          </p>

          <h1 className="brand-title">LINGO</h1>
          <h2 className="brand-subtitle">SURVIVOR</h2>

          <div className="title-ornament">
            <span>✧</span>
            <span className="ornament-line"></span>
            <span>✧</span>
          </div>

          <p className="tagline">
            Think Fast. Speak Smart. Survive Together.
          </p>
        </header>

        {screen === 'home' && (
          <section className="menu">
            <p className="menu-intro">CHOOSE YOUR DESTINY</p>

            <button
              className="wood-button"
              onClick={teacherLogin}
              disabled={busy}
            >
              <span className="plank-symbol">✦</span>
              <span>
                {busy ? 'PLEASE WAIT...' : 'TEACHER • CREATE GAME'}
              </span>
              <span className="plank-arrow">›</span>
            </button>

            <button
              className="wood-button"
              onClick={() => setScreen('join')}
            >
              <span className="plank-symbol">✧</span>
              <span>JOIN THE ADVENTURE</span>
              <span className="plank-arrow">›</span>
            </button>
          </section>
        )}

        {screen === 'create' && (
          <section className="menu form-menu">
            <p className="menu-intro">YOUR EXPEDITION STARTS HERE</p>
            <h2 className="screen-title">CREATE YOUR GAME</h2>

            <input
              placeholder="Enter your name"
              value={name}
              onChange={e => setName(e.target.value)}
            />

            <button
              className="wood-button"
              onClick={createGame}
              disabled={busy}
            >
              <span className="plank-symbol">✦</span>
              <span>{busy ? 'CREATING...' : 'CREATE ROOM'}</span>
              <span className="plank-arrow">›</span>
            </button>

            <button
              className="wood-button back-button"
              onClick={() => setScreen('home')}
            >
              <span className="plank-symbol">‹</span>
              <span>GO BACK</span>
              <span className="plank-arrow">‹</span>
            </button>
          </section>
        )}

        {screen === 'join' && (
          <section className="menu form-menu">
            <p className="menu-intro">THE ISLAND IS WAITING</p>
            <h2 className="screen-title">JOIN THE ADVENTURE</h2>

            <input
              placeholder="Your adventurer name"
              value={name}
              onChange={e => setName(e.target.value)}
            />

            <input
              placeholder="Enter room code"
              value={roomCode}
              onChange={e => setRoomCode(e.target.value.toUpperCase())}
            />

            <button
              className="wood-button"
              onClick={joinGame}
              disabled={busy}
            >
              <span className="plank-symbol">✦</span>
              <span>{busy ? 'JOINING...' : 'ENTER THE ISLAND'}</span>
              <span className="plank-arrow">›</span>
            </button>

            <button
              className="wood-button back-button"
              onClick={() => setScreen('home')}
            >
              <span className="plank-symbol">‹</span>
              <span>GO BACK</span>
              <span className="plank-arrow">‹</span>
            </button>
          </section>
        )}

        {screen === 'lobby' && (
          <section className="menu lobby-menu">
            <p className="menu-intro">THE EXPEDITION IS GATHERING</p>
            <h2 className="screen-title">SURVIVOR LOBBY</h2>

            <p className="muted">YOUR ROOM CODE</p>
            <div className="code">{roomCode}</div>

            <h3 className="players-title">
              SURVIVORS ({players.length}/20)
            </h3>

            <p className="muted">
              {players.length < 20
                ? `Waiting for ${20 - players.length} more players...`
                : 'All survivors have arrived!'}
            </p>

            {TEAMS.map(team => {
              const members = players.filter(
                player => player.teamId === team.id
              );

              return (
                <div className="team-card" key={team.id}>
                  <h3>
                    {team.symbol} {team.name} ({members.length}/5)
                  </h3>

                  {members.map(player => (
                    <div className="player" key={player.uid}>
                      ✦ {player.name}
                    </div>
                  ))}
                </div>
              );
            })}

            {role === 'teacher' && (
              <button
                className="wood-button"
                onClick={startGame}
                disabled={busy || players.length !== 20}
              >
                <span className="plank-symbol">✦</span>
                <span>
                  {busy ? 'STARTING...' : 'START GAME'}
                </span>
                <span className="plank-arrow">›</span>
              </button>
            )}

            {role === 'player' && (
              <p className="muted">
                Your team: {TEAMS.find(t => t.id === myTeam)?.name || 'Waiting...'}
                <br />
                Waiting for the teacher to start the game...
              </p>
            )}
          </section>
        )}

        {screen === 'island' && (
          <section className="menu island-menu">
            <p className="menu-intro">THE EXPEDITION HAS BEGUN</p>
            <h2 className="screen-title">WELCOME TO THE ISLAND</h2>

            <p className="muted">
              Your adventure starts now.
            </p>

            <div className="team-card">
              <h3>
                {TEAMS.find(t => t.id === myTeam)?.symbol}{' '}
                {TEAMS.find(t => t.id === myTeam)?.name || 'SURVIVOR'}
              </h3>
            </div>

            <p className="muted">
              Prepare yourself for the challenges ahead...
            </p>
          </section>
        )}

        <footer className="game-footer">
          ✧ LINGO CLUB ✧
        </footer>
      </div>
    </main>
  );
}




