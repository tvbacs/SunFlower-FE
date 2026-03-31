// ============================================================
// GRAMMAR DATA — Nội dung tĩnh do người dùng biên soạn
// ============================================================

export type GrammarExercise = {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

export type GrammarLesson = {
  id: string;
  title: string;
  subtitle?: string;
  icon?: string;
  content: string;
  exercises?: GrammarExercise[];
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
      content: '[ Bạn sẽ điền nội dung bài học Các Thì Tiếng Anh vào đây ]',
      exercises: [],
    },
    {
      id: 'basic_2',
      title: 'Câu Điều Kiện',
      subtitle: 'Loại 0, 1, 2, 3 và hỗn hợp',
      icon: 'git-branch-outline',
      content: '[ Bạn sẽ điền nội dung bài học Câu Điều Kiện vào đây ]',
      exercises: [],
    },
    {
      id: 'basic_3',
      title: 'Câu Bị Động',
      subtitle: 'Passive Voice',
      icon: 'swap-horizontal-outline',
      content: '[ Bạn sẽ điền nội dung bài học Câu Bị Động vào đây ]',
      exercises: [],
    },
    {
      id: 'basic_4',
      title: 'Mệnh Đề Quan Hệ',
      subtitle: 'Who, which, that, whose...',
      icon: 'link-outline',
      content: '[ Bạn sẽ điền nội dung bài học Mệnh Đề Quan Hệ vào đây ]',
      exercises: [],
    },
    {
      id: 'basic_5',
      title: 'Động Từ Khuyết Thiếu',
      subtitle: 'Can, could, may, must...',
      icon: 'hand-left-outline',
      content: '[ Bạn sẽ điền nội dung bài học Động Từ Khuyết Thiếu vào đây ]',
      exercises: [],
    },
    {
      id: 'basic_6',
      title: 'Gerund & Infinitive',
      subtitle: 'V-ing và To-V',
      icon: 'play-forward-outline',
      content: '[ Bạn sẽ điền nội dung bài học Gerund & Infinitive vào đây ]',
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
        content: '[ Bạn sẽ điền nội dung Part 1 — bài 1 vào đây ]',
      },
    ],
  },
  {
    id: 'toeic_part2',
    title: 'TOEIC Part 2',
    subtitle: 'Câu hỏi & Phản hồi',
    icon: 'chatbubbles-outline',
    color: '#F97316',
    darkColor: '#C2410C',
    lessons: [
      {
        id: 'toeic_2_wh_who',
        title: 'Câu hỏi: WHO',
        subtitle: 'Hỏi về người, chức vụ, bộ phận',
        content: `Dấu hiệu: Câu hỏi bắt đầu bằng "Who".\n\n💡 ĐÁP ÁN THƯỜNG ĐÚNG:\n• Tên người cụ thể.\n• Chức vụ/Nghề nghiệp (Manager, Assistant...).\n• Tên phòng ban (Accounting, HR...).\n• Đại từ nhân xưng (I, He, She...), đại từ bất định (Anyone...).\n• Cụm từ "The one...", "The person outside".\n\n⚠️ BẪY THƯỜNG GẶP:\n• Lặp từ, đồng âm (Who/How).\n• Trả lời Yes/No (TUYỆT ĐỐI KHÔNG CHỌN).`,
      },
      {
        id: 'toeic_2_wh_where',
        title: 'Câu hỏi: WHERE',
        subtitle: 'Hỏi về nơi chốn, vị trí',
        content: `Dấu hiệu: Câu hỏi bắt đầu bằng "Where".\n\n💡 ĐÁP ÁN THƯỜNG ĐÚNG:\n• Giới từ + nơi chốn (In/At/On...).\n• Từ chỉ vị trí (Next to, Beside...).\n• Chỉ đường (Go straight, turn left...).\n• Gián tiếp: "On the map", "Check the directory".\n\n⚠️ BẪY THƯỜNG GẶP:\n• Trả lời bằng thời gian (When).\n• Từ đồng âm (Where/Wear).\n• Trả lời Yes/No.`,
      },
      {
        id: 'toeic_2_wh_when',
        title: 'Câu hỏi: WHEN',
        subtitle: 'Hỏi về thời gian, thời điểm',
        content: `Dấu hiệu: Câu hỏi bắt đầu bằng "When".\n\n💡 ĐÁP ÁN THƯỜNG ĐÚNG:\n• Mốc thời gian (In/At/On...).\n• Thời gian tương đối (After/Before/By the end of...).\n• Cụm từ: "No later than", "Not until", "As soon as".\n\n⚠️ BẪY THƯỜNG GẶP:\n• Trả lời bằng nơi chốn (Where).\n• Nhầm lẫn thì (Quá khứ/Tương lai).\n• Trả lời Yes/No.`,
      },
      {
        id: 'toeic_2_wh_why',
        title: 'Câu hỏi: WHY',
        subtitle: 'Hỏi về lý do, nguyên nhân',
        content: `Dấu hiệu: Câu hỏi bắt đầu bằng "Why".\n\n💡 ĐÁP ÁN THƯỜNG ĐÚNG:\n• Bắt đầu bằng: Because, Since, As, Now that.\n• Do nguyên nhân: Because of, Due to.\n• Mục đích: To + V, In order to.\n• Gián tiếp: Giải thích tình huống.\n\n⚠️ BẪY THƯỜNG GẶP:\n• "Because" nhưng lý do không liên quan.\n• Trả lời Yes/No.`,
      },
      {
        id: 'toeic_2_wh_what_which',
        title: 'Câu hỏi: WHAT/WHICH',
        subtitle: 'Hỏi về vật, thông tin cụ thể',
        content: `💡 ĐÁP ÁN THƯỜNG ĐÚNG:\n• Danh từ chỉ vật/thông tin.\n• Which one -> Trả lời có "one".\n• What color -> Trả lời màu sắc.\n\n🎯 TỪ KHÓA ƯU TIÊN:\nMemo, agenda, schedule, notice, summary, instruction, manual.\n\n⚠️ LUẬT VÀNG:\nKhông chọn Yes/No cho câu hỏi W-How.`,
      },
      {
        id: 'toeic_2_how',
        title: 'Câu hỏi: HOW',
        subtitle: 'Cách thức, số lượng, khoảng cách',
        content: `💡 CÁC DẠNG HOW:\n• How (cách thức): By + V-ing, phương tiện.\n• How much (giá): Giá tiền, "Depends on...".\n• How many (lượng): Con số, "A dozen", "Several".\n• How long (khoảng t.gian): Since/For, "It takes...".\n• How far (khoảng cách): Units (km, miles), "Walking distance".\n• How often (tần suất): Once/Twice, Adv tần suất.`,
      },
      {
        id: 'toeic_2_or_tag',
        title: 'LỰA CHỌN (OR) & CÂU HỎI ĐUÔI',
        subtitle: 'Choice & Tag Questions',
        content: `💡 LỰA CHỌN (OR):\n• LUẬT: Không chọn Yes/No/OK/Sure.\n• ĐÁP ÁN: Chọn 1 trong 2, "Both", "Either", "Neither".\n\n💡 CÂU HỎI ĐUÔI (TAG):\n• Quy tắc: Ưu tiên chọn Yes/No.`,
      },
      {
        id: 'toeic_2_yes_no_suggestion',
        title: 'YES/NO & LỜI GỢI Ý',
        subtitle: 'Yes/No & Suggestions',
        content: `💡 CÂU HỎI YES/NO:\n• Ưu tiên chọn Yes/No.\n\n💡 LỜI GỢI Ý (SUGGESTION):\n• Đồng ý: Of course, Certainly, Sounds great.\n• Từ chối: No thanks, I'm afraid..., Unfortunately.\n• Do dự: "I'm not sure", "I haven't decided yet".`,
      },
      {
        id: 'toeic_2_statement',
        title: 'CÂU TRẦN THUẬT (STATEMENT)',
        subtitle: 'Câu kể, không phải câu hỏi',
        content: `💡 CÁCH PHẢN HỒI:\n• Câu hỏi ngược lại.\n• Câu cầu khiến (Please...).\n• Đồng tình/Phản đối (Yes/No).`,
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
        content: '[ Bạn sẽ điền nội dung Part 3 — bài 1 vào đây ]',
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
        content: '[ Bạn sẽ điền nội dung Part 5 — bài 1 vào đây ]',
      },
    ],
  },
];

export const ALL_CATEGORIES = [BASIC_GRAMMAR, ...TOEIC_GRAMMAR];