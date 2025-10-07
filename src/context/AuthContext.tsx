
'use client';

import { createContext, useState, ReactNode, useEffect, useCallback } from 'react';
import { User as AppUser } from '@/lib/types';
import { compulsorySubjects as defaultCompulsory, examSchedule } from '@/lib/mock-data';
import { auth, db } from '@/lib/firebase';
import { GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';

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
  hasCompletedTrial?: boolean;
  attendance?: Record<string, string>; // examId: timestamp
}

interface AuthContextType {
  user: AppUser | null;
  studentData: VerifiedStudent | null; // Use the more detailed interface
  isAuthenticated: boolean;
  isVerified: boolean;
  isLoading: boolean;
  subjects: string[];
  hasChosenOptionalSubjects: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  verifyStudent: (studentData: Omit<VerifiedStudent, 'subjects' | 'email' | 'uid' | 'hasCompletedTrial' | 'attendance'>) => Promise<void>;
  setSubjects: (subjects: string[]) => void;
  completeTrial: () => Promise<void>;
  markStudentAttendance: (examId: string) => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AppUser | null>(null);
  const [studentData, setStudentData] = useState<VerifiedStudent | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true); // Start as true

  const isAuthenticated = !!user;
  const isVerified = !!studentData;

  const baseSubjects = studentData?.subjects || defaultCompulsory;
  
  // This is the accurate check for whether the user has selected their optional subjects.
  const hasChosenOptionalSubjects = (studentData?.subjects.length ?? 0) > defaultCompulsory.length;

  // For testing, we ensure the "TEST" subject is always present in the list of subjects used by the app.
  const testExam = examSchedule.find(e => e.id === 'test-999');
  const subjects = (testExam && !baseSubjects.includes(testExam.subject)) 
    ? [...baseSubjects, testExam.subject] 
    : baseSubjects;


  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: FirebaseUser | null) => {
      try {
        if (firebaseUser) {
          const userForContext: AppUser = {
            name: firebaseUser.displayName || 'User',
            email: firebaseUser.email || '',
          };
          setUser(userForContext);

          const studentDocRef = doc(db, 'students', firebaseUser.uid);
          const studentDocSnap = await getDoc(studentDocRef);

          if (studentDocSnap.exists()) {
            setStudentData(studentDocSnap.data() as VerifiedStudent);
          } else {
            setStudentData(null); // Explicitly set to null if not verified
          }
        } else {
          // User is signed out
          setUser(null);
          setStudentData(null);
        }
      } catch (error) {
        console.error("Auth state change error:", error);
        // Ensure state is reset on error
        setUser(null);
        setStudentData(null);
      } finally {
        // This is crucial: set loading to false AFTER all async operations are done
        setIsLoading(false);
      }
    });

    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, []); // Empty dependency array ensures this runs only once on mount

  const login = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Error during Google sign-in:", error);
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  const verifyStudent = async (verificationData: Omit<VerifiedStudent, 'subjects' | 'email' | 'uid' | 'hasCompletedTrial' | 'attendance'>) => {
    if (!auth.currentUser) throw new Error("User not authenticated.");

    const newStudentData: VerifiedStudent = {
      ...verificationData,
      uid: auth.currentUser.uid,
      email: auth.currentUser.email || '',
      subjects: defaultCompulsory,
      hasCompletedTrial: false,
      attendance: {},
    };

    const studentDocRef = doc(db, 'students', auth.currentUser.uid);
    await setDoc(studentDocRef, newStudentData);
    setStudentData(newStudentData); // Update state immediately
  };
  
  const setSubjects = async (newSubjects: string[]) => {
    if (!studentData) return;
    
    const studentDocRef = doc(db, 'students', studentData.uid);
    
    await updateDoc(studentDocRef, { subjects: newSubjects });
    setStudentData(prev => prev ? { ...prev, subjects: newSubjects } : null);
  };

  const completeTrial = useCallback(async () => {
    if (studentData && !studentData.hasCompletedTrial) {
      const studentDocRef = doc(db, 'students', studentData.uid);
      await updateDoc(studentDocRef, { hasCompletedTrial: true });
      setStudentData(prev => prev ? { ...prev, hasCompletedTrial: true } : null);
    }
  }, [studentData]);

  const markStudentAttendance = useCallback(async (examId: string) => {
    if (!studentData) return;
    
    const newAttendance = {
        ...studentData.attendance,
        [examId]: new Date().toISOString()
    };

    const studentDocRef = doc(db, 'students', studentData.uid);
    await updateDoc(studentDocRef, { attendance: newAttendance });

    setStudentData(prev => prev ? { ...prev, attendance: newAttendance } : null);
  }, [studentData]);

  return (
    <AuthContext.Provider
      value={{
        user,
        studentData,
        isAuthenticated,
        isVerified,
        isLoading,
        subjects,
        hasChosenOptionalSubjects,
        login,
        logout,
        verifyStudent,
        setSubjects,
        completeTrial,
        markStudentAttendance,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
