'use client';

import { createContext, useState, ReactNode, useEffect } from 'react';
import { Student, User } from '@/lib/types';
import { compulsorySubjects as defaultCompulsory } from '@/lib/mock-data';

interface AuthContextType {
  user: User | null;
  studentData: Student | null;
  isAuthenticated: boolean;
  isVerified: boolean;
  isLoading: boolean;
  subjects: string[];
  login: (user: User) => void;
  logout: () => void;
  verifyStudent: (student: Student) => void;
  setSubjects: (subjects: string[]) => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [studentData, setStudentData] = useState<Student | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isVerified, setIsVerified] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [subjects, setSubjectsState] = useState<string[]>(defaultCompulsory);

  useEffect(() => {
    try {
      const storedUser = localStorage.getItem('user');
      const storedStudent = localStorage.getItem('studentData');
      const storedSubjects = localStorage.getItem('subjects');
      
      if (storedUser) {
        setUser(JSON.parse(storedUser));
        setIsAuthenticated(true);
      }
      if (storedStudent) {
        setStudentData(JSON.parse(storedStudent));
        setIsVerified(true);
      }
      if (storedSubjects) {
        setSubjectsState(JSON.parse(storedSubjects));
      }
    } catch (error) {
      console.error("Failed to parse from localStorage", error);
      // Clear potentially corrupted storage
      localStorage.clear();
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = (userData: User) => {
    setUser(userData);
    setIsAuthenticated(true);
    localStorage.setItem('user', JSON.stringify(userData));
  };

  const logout = () => {
    setUser(null);
    setStudentData(null);
    setIsAuthenticated(false);
    setIsVerified(false);
    setSubjectsState(defaultCompulsory);
    localStorage.clear();
  };

  const verifyStudent = (student: Student) => {
    setStudentData(student);
    setIsVerified(true);
    localStorage.setItem('studentData', JSON.stringify(student));
  };
  
  const setSubjects = (newSubjects: string[]) => {
    setSubjectsState(newSubjects);
    localStorage.setItem('subjects', JSON.stringify(newSubjects));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        studentData,
        isAuthenticated,
        isVerified,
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
