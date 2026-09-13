import { Ionicons } from '@expo/vector-icons';

export type TimeOfDayPeriod = 'morning' | 'afternoon' | 'evening' | 'night';

export interface TimeOfDayConfig {
  period: TimeOfDayPeriod;
  greeting: string;
  emoji: string;
  quote: string;
  image: any;
  overlayGradient: [string, string];
  weather: {
    temp: string;
    condition: string;
    icon: keyof typeof Ionicons.glyphMap;
  };
}

export const getTimeOfDayConfig = (date: Date = new Date()): TimeOfDayConfig => {
  const hour = date.getHours();

  if (hour >= 5 && hour < 12) {
    // Morning: 5 AM - 11:59 AM
    return {
      period: 'morning',
      greeting: 'Good Morning',
      emoji: '☀️',
      quote: '“Every morning brings new potential. Make today count.”',
      image: require('../../assets/home_header_morning.jpg'),
      overlayGradient: ['rgba(30, 20, 10, 0.25)', 'rgba(15, 20, 30, 0.75)'],
      weather: {
        temp: '22°C',
        condition: 'Sunny',
        icon: 'sunny-outline',
      },
    };
  } else if (hour >= 12 && hour < 17) {
    // Afternoon: 12 PM - 4:59 PM
    return {
      period: 'afternoon',
      greeting: 'Good Afternoon',
      emoji: '☀️',
      quote: '“Focus on being productive instead of just busy.”',
      image: require('../../assets/home_header_afternoon.jpg'),
      overlayGradient: ['rgba(10, 25, 45, 0.2)', 'rgba(15, 23, 42, 0.75)'],
      weather: {
        temp: '28°C',
        condition: 'Partly Cloudy',
        icon: 'partly-sunny-outline',
      },
    };
  } else if (hour >= 17 && hour < 21) {
    // Evening: 5 PM - 8:59 PM (Matches user's reference screenshot!)
    return {
      period: 'evening',
      greeting: 'Good Evening',
      emoji: '👋',
      quote: '“Small steps every day lead to big results.”',
      image: require('../../assets/home_header_evening.jpg'),
      overlayGradient: ['rgba(20, 10, 30, 0.2)', 'rgba(10, 15, 30, 0.8)'],
      weather: {
        temp: '26°C',
        condition: 'Clear Sky',
        icon: 'moon-outline',
      },
    };
  } else {
    // Night: 9 PM - 4:59 AM
    return {
      period: 'night',
      greeting: 'Good Night',
      emoji: '🌙',
      quote: '“Rest, recharge, and dream big for tomorrow.”',
      image: require('../../assets/home_header_night.jpg'),
      overlayGradient: ['rgba(5, 8, 20, 0.55)', 'rgba(5, 8, 20, 0.88)'],
      weather: {
        temp: '19°C',
        condition: 'Clear Night',
        icon: 'moon-outline',
      },
    };
  }
};
