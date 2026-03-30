// ============================================================
// GRAMMAR DATA — Nội dung tĩnh do người dùng biên soạn
// Chỉ cần điền nội dung vào các trường content/exercises
// ============================================================

export type GrammarLesson = {
  id: string;
  title: string;
  subtitle?: string;
  icon?: string;
  content: string; // Nội dung lý thuyết dạng plain text (bạn điền vào đây)
  exercises?: GrammarExercise[];
};

export type GrammarExercise = {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

export type GrammarCategory = {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  darkColor: string;
  lessons: GrammarLesson[];
};

// ============================================================
// NGỮ PHÁP CƠ BẢN
// ============================================================
export const BASIC_GRAMMAR: GrammarCategory = {
  id: 'basic',
  title: 'Ngữ Pháp Cơ Bản',
  subtitle: 'Nền tảng tiếng Anh vững chắc',
  icon: 'book',
  color: '#3B82F6',
  darkColor: '#2563EB',
  lessons: [
    {
      id: 'basic_1',
      title: 'Các Thì Tiếng Anh',
      subtitle: 'Hiện tại, quá khứ, tương lai',
      icon: 'time-outline',
      content:
        '[ Bạn sẽ điền nội dung bài học Các Thì Tiếng Anh vào đây ]',
      exercises: [],
    },
    {
      id: 'basic_2',
      title: 'Câu Điều Kiện',
      subtitle: 'Loại 0, 1, 2, 3 và hỗn hợp',
      icon: 'git-branch-outline',
      content:
        '[ Bạn sẽ điền nội dung bài học Câu Điều Kiện vào đây ]',
      exercises: [],
    },
    {
      id: 'basic_3',
      title: 'Câu Bị Động',
      subtitle: 'Passive Voice',
      icon: 'swap-horizontal-outline',
      content:
        '[ Bạn sẽ điền nội dung bài học Câu Bị Động vào đây ]',
      exercises: [],
    },
    {
      id: 'basic_4',
      title: 'Mệnh Đề Quan Hệ',
      subtitle: 'Who, which, that, whose...',
      icon: 'link-outline',
      content:
        '[ Bạn sẽ điền nội dung bài học Mệnh Đề Quan Hệ vào đây ]',
      exercises: [],
    },
    {
      id: 'basic_5',
      title: 'Động Từ Khuyết Thiếu',
      subtitle: 'Can, could, may, must...',
      icon: 'hand-left-outline',
      content:
        '[ Bạn sẽ điền nội dung bài học Động Từ Khuyết Thiếu vào đây ]',
      exercises: [],
    },
    {
      id: 'basic_6',
      title: 'Gerund & Infinitive',
      subtitle: 'V-ing và To-V',
      icon: 'play-forward-outline',
      content:
        '[ Bạn sẽ điền nội dung bài học Gerund & Infinitive vào đây ]',
      exercises: [],
    },
  ],
};

// ============================================================
// NGỮ PHÁP TOEIC — chia theo Part
// ============================================================
export const TOEIC_GRAMMAR: GrammarCategory[] = [
  {
    id: 'toeic_part1',
    title: 'TOEIC Part 1',
    subtitle: 'Mô tả hình ảnh',
    icon: 'image-outline',
    color: '#EF4444',
    darkColor: '#B91C1C',
    lessons: [
      {
        id: 'toeic_1_1',
        title: 'Cấu trúc câu bị động Part 1',
        subtitle: 'Passive trong mô tả ảnh',
        content:
          '[ Bạn sẽ điền nội dung Part 1 — bài 1 vào đây ]',
        exercises: [],
      },
      {
        id: 'toeic_1_2',
        title: 'Từ vựng thường gặp Part 1',
        subtitle: 'Địa điểm, hành động, vật thể',
        content:
          '[ Bạn sẽ điền nội dung Part 1 — bài 2 vào đây ]',
        exercises: [],
      },
    ],
  },
  {
    id: 'toeic_part2',
    title: 'TOEIC Part 2',
    subtitle: 'Câu hỏi & phản hồi',
    icon: 'chatbubbles-outline',
    color: '#F97316',
    darkColor: '#C2410C',
    lessons: [
      {
        id: 'toeic_2_1',
        title: 'Câu hỏi Yes/No',
        subtitle: 'Phân biệt & trả lời đúng',
        content:
          '[ Bạn sẽ điền nội dung Part 2 — bài 1 vào đây ]',
        exercises: [],
      },
      {
        id: 'toeic_2_2',
        title: 'Câu hỏi Wh-questions',
        subtitle: 'Who, What, When, Where, Why...',
        content:
          '[ Bạn sẽ điền nội dung Part 2 — bài 2 vào đây ]',
        exercises: [],
      },
    ],
  },
  {
    id: 'toeic_part3',
    title: 'TOEIC Part 3',
    subtitle: 'Đoạn hội thoại',
    icon: 'mic-outline',
    color: '#EAB308',
    darkColor: '#A16207',
    lessons: [
      {
        id: 'toeic_3_1',
        title: 'Từ vựng văn phòng',
        subtitle: 'Thường gặp trong hội thoại',
        content:
          '[ Bạn sẽ điền nội dung Part 3 — bài 1 vào đây ]',
        exercises: [],
      },
      {
        id: 'toeic_3_2',
        title: 'Câu hỏi suy luận',
        subtitle: 'Câu ngụ ý & hàm ý',
        content:
          '[ Bạn sẽ điền nội dung Part 3 — bài 2 vào đây ]',
        exercises: [],
      },
    ],
  },
  {
    id: 'toeic_part4',
    title: 'TOEIC Part 4',
    subtitle: 'Bài nói đơn',
    icon: 'radio-outline',
    color: '#10B981',
    darkColor: '#047857',
    lessons: [
      {
        id: 'toeic_4_1',
        title: 'Thông báo & quảng cáo',
        subtitle: 'Announcement & Advertisement',
        content:
          '[ Bạn sẽ điền nội dung Part 4 — bài 1 vào đây ]',
        exercises: [],
      },
    ],
  },
  {
    id: 'toeic_part5',
    title: 'TOEIC Part 5',
    subtitle: 'Điền từ vào chỗ trống',
    icon: 'pencil-outline',
    color: '#3B82F6',
    darkColor: '#1D4ED8',
    lessons: [
      {
        id: 'toeic_5_1',
        title: 'Danh từ & Đại từ',
        subtitle: 'Noun & Pronoun',
        content:
          '[ Bạn sẽ điền nội dung Part 5 — bài 1 vào đây ]',
        exercises: [],
      },
      {
        id: 'toeic_5_2',
        title: 'Động từ & Thì',
        subtitle: 'Verb forms & Tenses',
        content:
          '[ Bạn sẽ điền nội dung Part 5 — bài 2 vào đây ]',
        exercises: [],
      },
      {
        id: 'toeic_5_3',
        title: 'Tính từ & Trạng từ',
        subtitle: 'Adjective & Adverb',
        content:
          '[ Bạn sẽ điền nội dung Part 5 — bài 3 vào đây ]',
        exercises: [],
      },
      {
        id: 'toeic_5_4',
        title: 'Giới từ & Liên từ',
        subtitle: 'Preposition & Conjunction',
        content:
          '[ Bạn sẽ điền nội dung Part 5 — bài 4 vào đây ]',
        exercises: [],
      },
    ],
  },
  {
    id: 'toeic_part6',
    title: 'TOEIC Part 6',
    subtitle: 'Điền từ vào đoạn văn',
    icon: 'document-text-outline',
    color: '#8B5CF6',
    darkColor: '#6D28D9',
    lessons: [
      {
        id: 'toeic_6_1',
        title: 'Chiến thuật làm Part 6',
        subtitle: 'Đọc ngữ cảnh toàn bài',
        content:
          '[ Bạn sẽ điền nội dung Part 6 — bài 1 vào đây ]',
        exercises: [],
      },
    ],
  },
  {
    id: 'toeic_part7',
    title: 'TOEIC Part 7',
    subtitle: 'Đọc hiểu',
    icon: 'library-outline',
    color: '#EC4899',
    darkColor: '#BE185D',
    lessons: [
      {
        id: 'toeic_7_1',
        title: 'Email & Thư từ',
        subtitle: 'Kỹ năng đọc nhanh',
        content:
          '[ Bạn sẽ điền nội dung Part 7 — bài 1 vào đây ]',
        exercises: [],
      },
      {
        id: 'toeic_7_2',
        title: 'Bài đọc đôi & ba',
        subtitle: 'Double & Triple Passage',
        content:
          '[ Bạn sẽ điền nội dung Part 7 — bài 2 vào đây ]',
        exercises: [],
      },
    ],
  },
];

export const ALL_CATEGORIES = [BASIC_GRAMMAR, ...TOEIC_GRAMMAR];
