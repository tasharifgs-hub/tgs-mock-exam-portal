'use client';

import { useState, useEffect } from 'react';
import { Skeleton } from '../ui/skeleton';

interface CountdownProps {
  targetDate: string;
  onComplete?: () => void;
  prefix?: string;
  completedText?: string;
}

const Countdown = ({ targetDate, onComplete, prefix, completedText }: CountdownProps) => {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const calculateTimeLeft = () => {
    const difference = +new Date(targetDate) - +new Date();
    let timeLeft: { [key: string]: number } = {};

    if (difference > 0) {
      timeLeft = {
        days: Math.floor(difference / (1000 * 60 * 60 * 24)),
        hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((difference / 1000 / 60) % 60),
        seconds: Math.floor((difference / 1000) % 60),
      };
    }
    return timeLeft;
  };

  const [timeLeft, setTimeLeft] = useState(calculateTimeLeft());

  useEffect(() => {
    if (!isClient) return;

    const timer = setTimeout(() => {
      const newTimeLeft = calculateTimeLeft();
      setTimeLeft(newTimeLeft);

      if (Object.keys(newTimeLeft).length === 0) {
        if (onComplete) {
          onComplete();
        }
      }
    }, 1000);

    return () => clearTimeout(timer);
  });

  if (!isClient) {
    return <Skeleton className="h-5 w-48" />;
  }
  
  const timerComponents: JSX.Element[] = [];

  Object.entries(timeLeft).forEach(([interval, value]) => {
    if (value > 0) {
      timerComponents.push(
        <span key={interval}>
          {value} {interval}{" "}
        </span>
      );
    }
  });

  return (
    <div className="text-sm font-medium text-muted-foreground">
      {timerComponents.length ? (
        <>
          {prefix}{' '}
          <span className="font-semibold text-primary">{timerComponents}</span>
        </>
      ) : (
        <span>{completedText || 'Event has started.'}</span>
      )}
    </div>
  );
};

export default Countdown;
