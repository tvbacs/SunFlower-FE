import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Cách hiển thị thông báo khi app đang mở
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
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
      console.log('Failed to get push token for push notification!');
      return;
    }
    // Lấy token nếu cần gửi Push từ Server (FCM/APNs)
    // token = (await Notifications.getExpoPushTokenAsync()).data;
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
