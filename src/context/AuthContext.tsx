'use client';

import { createContext, useState, ReactNode, useEffect } from 'react';
import { User } from '@/lib/types';
import { compulsorySubjects as defaultCompulsory } from '@/lib/mock-data';
import { auth, db } from '@/lib/firebase';
import { GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';

// Define a more detailed Student interface that will be stored in Firestore
interface VerifiedStudent {
  uid: string;
  email: string;
  name: string;
  tgsRegistrationId: string;
  tgsUniqueId: string;
  rollCode: string;
  rollNumber: string;
  mobileNo: string;
  subjects: string[];
}

interface AuthContextType {
  user: User | null;
  studentData: VerifiedStudent | null; // Use the more detailed interface
  isAuthenticated: boolean;
  isVerified: boolean;
  isLoading: boolean;
  subjects: string[];
  login: () => Promise<void>;
  logout: () => Promise<void>;
  verifyStudent: (studentData: Omit<VerifiedStudent, 'subjects' | 'email' | 'uid'>) => Promise<void>;
  setSubjects: (subjects: string[]) => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [studentData, setStudentData] = useState<VerifiedStudent | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const isUserAuthenticated = !!user;
  const isStudentVerified = !!studentData;

  // Derived from studentData, with a fallback to default
  const subjects = studentData?.subjects || defaultCompulsory;

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        if (firebaseUser) {
          const userForContext: User = {
            name: firebaseUser.displayName || 'User',
            email: firebaseUser.email || '',
          };
          setUser(userForContext);
  
          // User is logged in, check if they are already verified in our 'students' collection
          const studentDocRef = doc(db, 'students', firebaseUser.uid);
          const studentDocSnap = await getDoc(studentDocRef);
  
          if (studentDocSnap.exists()) {
            setStudentData(studentDocSnap.data() as VerifiedStudent);
          } else {
            setStudentData(null); // Not verified yet
          }
        } else {
          setUser(null);
          setStudentData(null);
        }
      } catch (error) {
        console.error("Error during auth state change:", error);
        setUser(null);
        setStudentData(null);
      } finally {
        setIsLoading(false); 
      }
    });

    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, []);

  const login = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
      // onAuthStateChanged will handle setting user state and checking verification
    } catch (error) {
      console.error("Error during Google sign-in:", error);
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
      setUser(null);
      setStudentData(null);
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  const verifyStudent = async (verificationData: Omit<VerifiedStudent, 'subjects' | 'email' | 'uid'>) => {
    if (!user || !auth.currentUser) throw new Error("User not authenticated.");

    const newStudentData: VerifiedStudent = {
      ...verificationData,
      uid: auth.currentUser.uid,
      email: user.email,
      subjects: defaultCompulsory, // Start with default compulsory subjects
    };

    const studentDocRef = doc(db, 'students', auth.currentUser.uid);
    await setDoc(studentDocRef, newStudentData);
    setStudentData(newStudentData);
  };
  
  const setSubjects = async (newSubjects: string[]) => {
    if (!studentData) return;
    
    const updatedStudentData = { ...studentData, subjects: newSubjects };
    const studentDocRef = doc(db, 'students', studentData.uid);
    
    await setDoc(studentDocRef, updatedStudentData, { merge: true });
    setStudentData(updatedStudentData);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        studentData,
        isAuthenticated: isUserAuthenticated,
        isVerified: isStudentVerified,
        isLoading,
        subjects,
        login,
        logout,
        verifyStudent,
        setSubjects,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
