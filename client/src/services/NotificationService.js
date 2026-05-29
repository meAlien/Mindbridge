export const NotificationService = {
  requestPermission: async () => {
    if (!('Notification' in window)) {
      console.log('This browser does not support notifications');
      return false;
    }

    if (Notification.permission === 'granted') {
      return true;
    }

    const permission = await Notification.requestPermission();
    return permission === 'granted';
  },

  sendNotification: (title, options) => {
    if (Notification.permission === 'granted') {
      new Notification(title, {
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        ...options,
      });
    }
  },

  scheduleMoodReminder: () => {
    // In a real app, this would use a service worker or local notifications plugin
    // For this demo, we'll just show how it would be called
    console.log('Mood reminder scheduled');
  }
};
