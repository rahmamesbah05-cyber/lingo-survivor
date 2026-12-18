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
    if (!name.trim()) return alert('Enter your name.');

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

      if (!user || user.email) {
        const result = await signInAnonymously(auth);
        user = result.user;
      } else if (!user.isAnonymous) {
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

      await setDoc(doc(db, 'rooms', code, 'players', user.uid), {
        uid: user.uid,
        name: name.trim(),
        joinedAt: serverTimestamp()
      });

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

    const unsubscribe = onSnapshot(playersRef, snapshot => {
      setPlayers(snapshot.docs.map(item => item.data()));
    }, error => {
      console.error(error);
    });

    return () => unsubscribe();
  }, [screen, roomCode]);

  return (
    <main className="game">
      <style>{`
        * { box-sizing: border-box; }
        body {
          margin: 0;
          background: #071712;
          color: #f5f0df;</p>
            <h3>Players ({players.length})</h3>
            {players.map((player, index) => (
              <div className="player" key={player.uid || index}>
                {player.name}
              </div>
            ))}
            {role === 'teacher' && (
              <p>Waiting for survivors to join...</p>
            )}
          </div>
        )}

      </section>
    </main>
  );
}
