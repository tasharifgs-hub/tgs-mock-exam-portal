'use client';

import { useState, useEffect } from 'react';

interface CountdownProps {
  targetDate: string;
  onComplete?: () => void;
  prefix?: string;
  completedText?: string;
}

const Countdown = ({ targetDate, onComplete, prefix, completedText }: CountdownProps) => {
  const calculateTimeLeft = () => {
    const difference = +new Date(targetDate) - +new Date();
    let timeLeft = {};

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
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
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
    return <div className="h-7 w-48 animate-pulse rounded-md bg-muted" />;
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
