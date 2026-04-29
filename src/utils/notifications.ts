import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import Constants from 'expo-constants';

// Cách hiển thị thông báo khi app đang mở
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// Hàm xin quyền thông báo
export async function registerForPushNotificationsAsync() {
  let token;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }

  if (Device.isDevice) {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') {
      console.log('Failed to get notifications permissions!');
      return;
    }

    // Lấy token nếu cần gửi Push từ Server (FCM/APNs)
    // Lưu ý: Push Notifications (từ server) không hỗ trợ đầy đủ trên Expo Go.
    // Nếu bạn thấy Warning của Expo Go, đó là bình thường.
    try {
      
      const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? 'f001d2d3-14b9-492c-8141-dc6b90634dbd';
      token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    } catch (e) {
      console.log('Error getting push token (expected on Expo Go)', e);
    }
  } else {
    console.log('Must use physical device for Push Notifications');
  }

  return token;
}

// Cài đặt nhắc nhở thông minh: 
// 1. Nhắc 20h nếu hiện đang có từ cần ôn.
// 2. Nếu không có từ cần ôn lúc này, cài báo thức đúng vào giờ của từ tiếp theo sẽ đến "Thời điểm vàng".
export async function scheduleSmartReminder(goldenTimeCount: number, nextGoldenTime: string | null) {
  await Notifications.cancelAllScheduledNotificationsAsync();

  if (goldenTimeCount > 0) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "🌻 Đừng quên Thời Điểm Vàng!",
        body: `Bạn đang có ${goldenTimeCount} từ vựng cần ôn tập. Vào SunFlower ngay nhé!`,
        sound: true,
      },
      trigger: {
        hour: 20,
        minute: 0,
        repeats: true,
      } as any,
    });
  } else if (nextGoldenTime) {
    const nextDate = new Date(nextGoldenTime);
    if (nextDate > new Date()) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: "🌻 Đã đến Thời Điểm Vàng!",
          body: "Có từ vựng vừa tới lúc ôn tập! Vào SunFlower ngay kẻo lỡ nhịp học nha!",
          sound: true,
        },
        trigger: {
          date: nextDate,
          type: 'date'
        } as any,
      });
    }
  }
}

// Cài đặt thông báo ngay lập tức (để test)
export async function scheduleTestNotification() {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "🌻 Nhắc nhở từ SunFlower",
      body: "Đây là thông báo test! Bạn đã sẵn sàng học chưa?",
      sound: true,
    },
    trigger: null, // null nghĩa là gửi ngay lập tức
  });
}

// Cài đặt thông báo ôn tập cho 1 từ cụ thể sau X giờ
export async function scheduleWordReviewNotification(word: string, meaning: string, delayInHours: number = 2) {
  const triggerDate = new Date();
  triggerDate.setHours(triggerDate.getHours() + delayInHours);

  await Notifications.scheduleNotificationAsync({
    content: {
      title: "🌻 Ôn tập từ vựng",
      body: `${word}: ${meaning}`,
      sound: true,
      data: { word },
    },
    trigger: { date: triggerDate, type: 'date' } as any,
  });
}
