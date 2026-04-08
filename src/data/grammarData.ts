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
      title: 'Cấu Trúc Câu Đơn - Cụm Danh Từ',
      subtitle: 'Simple Sentence & Noun Phrase',
      icon: 'layers-outline',
      content: `CẤU TRÚC CÂU ĐƠN - CỤM DANH TỪ

I. CẤU TRÚC CÂU ĐƠN (SIMPLE SENTENCE)
Một câu đơn luôn có 2 thành phần chính: duy nhất 1 chủ ngữ + duy nhất 1 động từ chia thì.

1. Kí hiệu
S (Subject): Chủ ngữ - đối tượng thực hiện hành động. (Bản chất là 1 cụm danh từ thực hiện hành động).
V (Verb): Động từ - hành động của chủ ngữ, thể hiện thời gian (thì) thực hiện hành động.
O (Object): Tân ngữ - đối tượng chịu tác động của hành động. (Bản chất là 1 cụm danh từ chịu tác động của hành động).

2. Cách hình thành câu, cấu trúc mẫu câu đơn
Cấu trúc	Thành phần	Ví dụ
Cấu trúc 1	S + V nội (chia thì)	She sleeps.
Cấu trúc 2	S + V ngoại (chia thì) + O	My mom made a cake.
Cấu trúc 3	S + be (chia thì) + Adj/Ving/V3ed	She is beautiful.
		My mom is making a cake.
		The cake is made by my mom.

II. CỤM DANH TỪ (NOUN PHRASE - NP)

1. Định nghĩa và Chức năng
Định nghĩa: Là 1 cụm gồm một hoặc nhiều từ nhưng chắc chắn phải có thành phần chính là danh từ chính đứng cuối cụm đó.
Chức năng: Có 2 chức năng chính cơ bản là làm Chủ ngữ hoặc làm Tân ngữ của câu.
Mở rộng: Cụm danh từ còn kết hợp với giới từ phía trước tạo thành cụm giới từ chỉ thời gian, nơi chốn... Cụm giới từ là thành phần phụ để cung cấp thông tin trong câu.
Ex: Some children are playing soccer in the garden.
Cách dịch: Dịch từ nơi kết thúc quay trở về nơi bắt đầu của 1 cụm danh từ (dịch ngược từ dưới lên).

2. Dấu hiệu bắt đầu 1 cụm danh từ
- Mạo từ: a/an/the.
- Tính từ sở hữu: my, your, their, our, her, his, its.
- Dấu sở hữu cách: Phía sau dấu sở hữu cách phải có 1 cụm danh từ (Ex: Lan's house).
- Từ chỉ số lượng: two, three, many, much, several, some...
- Giới từ: for, at, on, in, to, with, under, among, without, during... (Phía sau giới từ phải có cụm danh từ, nhưng cụm danh từ không bao gồm giới từ).
- Ngoại động từ chủ động: Phía sau phải có 1 cụm danh từ.
- Đầu câu: Thường xuất phát là cụm danh từ làm chủ ngữ.

3. Dấu hiệu kết thúc 1 cụm danh từ
- Gặp giới từ: Cụm danh từ chạy đến trước giới từ thì dừng lại.
- Gặp động từ: Cụm danh từ chạy đến trước động từ thì dừng lại.
- Gặp liên từ, từ nối hoặc kết thúc câu.

4. Thành phần cấu trúc của 1 cụm danh từ
STT	Cấu trúc	Ví dụ
1	MT/TTSH + N	a/my teacher
2	MT/TTSH + Adj + N	a careful teacher
3	MT/TTSH + Adv + Adj + N	a really careful teacher
4	MT/TTSH + Adv + Adj + N' + N	a really careful English teacher
(Ghi chú: MT = Mạo từ; TTSH = Tính từ sở hữu)

III. BÀI TẬP THỰC HÀNH (DỊCH VÀ PHÂN TÍCH)
Ms. Wilson will conduct interviews with the 20 applicants for the marketing positions. | Ans: 2
Dịch: Cô Wilson sẽ thực hiện các cuộc phỏng vấn với 20 ứng viên cho các vị trí tiếp thị.
The software team's leader is knowledgeable about all the different computers. | Ans: 3
Dịch: Lãnh đạo của nhóm phần mềm thì hiểu biết về tất cả các máy tính khác nhau.
Because of his outstanding work, Mr. Yang is recommended for the position of marketing director by the board of directors. | Ans: 3
Dịch: Vì việc làm nổi bật của anh ấy, Mr. Yang đã được đề xuất cho vị trí giám đốc tiếp thị bởi ban giám đốc.
The chief engineer are instructing all the workers of the plant. | Ans: 3
Dịch: Kỹ sư trưởng đang hướng dẫn tất cả công nhân của nhà máy.
We participate in health insurance projects to improve employee satisfaction. | Ans: 1
Dịch: Chúng tôi tham gia vào các dự án bảo hiểm sức khỏe để cải thiện sự hài lòng của nhân viên.`,
      exercises: [],
    },
    {
      id: 'basic_2',
      title: 'Danh từ & Nghe Part 1',
      subtitle: 'Noun & Listening Part 1',
      icon: 'cube-outline',
      content: `DANH TỪ & NGHE PART 1

I. DANH TỪ (NOUN)
1. Vị trí và dấu hiệu nhận biết

Định nghĩa: Danh từ là những từ dùng để chỉ 1 đối tượng cụ thể như con người, sự vật hay hiện tượng.

Ví dụ: teacher (giáo viên), cat (con mèo), production (sự sản xuất).

Vị trí: Danh từ nằm trong cụm danh từ và thường đứng cuối cụm danh từ.

Dấu hiệu nhận biết (Hậu tố): Khi làm bài tập ngữ pháp, ta ưu tiên chọn danh từ dựa trên các đuôi sau:

- Danh từ chỉ vật: -ion, -ment, -ness, -sis, -ce, -ity, -ism (Ex: decision, environment, awareness, analysis, performance, ability, socialism...).
- Danh từ chỉ người: -er, -or, -ee, -ant, -ist, -yst (Ex: teacher, doctor, employee, assistant, analyst...).

2. Phân loại danh từ

Loại 1: Danh từ đếm được 
- Số ít: a/an + N số ít (Ex: a manager, an engineer).
- Số nhiều: Ns/es (Lưu ý các trường hợp đặc biệt: person – people, child – children).

Loại 2: Danh từ không đếm được 
- Đứng một mình (không cần a/an/s/es để chỉ số lượng, thường cần đơn vị đếm để gọi tên).

Ví dụ: a bottle of water, a bag of rice.

3. Các lưu ý quan trọng (Notes)

- N đếm được số ít: Không bao giờ đứng một mình, bắt buộc phải có mạo từ (a/an/the) hoặc tính từ sở hữu đứng trước.
- N chỉ người: Luôn luôn đếm được. Cần mạo từ/tính từ sở hữu trước số ít và thêm s/es cho số nhiều.
- Danh từ viết hoa: Là tên riêng, cho dù có “s” vẫn là danh từ số ít nên chọn động từ theo chủ ngữ số ít.
Ex: APT Industries is trying... (APT Industries là tên một công ty).
- Tính từ sở hữu và "the": Có thể đứng trước cả N đếm được and N không đếm được.
Ex: her money, her apple, her apples.

II. TRƯỜNG HỢP BẤT QUY TẮC
1. Những từ KHÔNG PHẢI là danh từ (Dễ nhầm lẫn) 
- mention (v): đề cập 
- consider (v): xem xét 
- deliver (v): giao hàng 
- guarantee (v): đảm bảo 

2. Những từ vừa là Danh từ vừa là Động từ 
- train: tàu lửa / đào tạo, huấn luyện 
- leave: lá cây / rời đi, để lại 
- issue: ấn bản, vấn đề / phát hành, phát ra 
- need, demand: nhu cầu / cần 
- supply: cung cấp, đồ cung ứng 
- store: cửa hàng / trữ, lưu trữ 
- sign: biển báo, biển hiệu / ký 
- charge: phí / tính phí, sạc 
- address: địa chỉ / bài nói chuyện, giải quyết 
- detail: chi tiết / trình bày chi tiết 

3. Danh từ đặc biệt đuôi “al” (V + al = N) 
- Approve (v) -> Approval (n): Sự đồng ý, phê chuẩn 
- Propose (v) -> Proposal (n): Bản đề xuất 
- Renew (v) -> Renewal (n): Sự gia hạn 
- Arrive (v) -> Arrival (n): Điểm đến, sự đến 
- Dispose (v) -> Disposal (n): Sự vứt bỏ 
- Remove (v) -> Removal (n): Sự di chuyển, loại bỏ 

4. Danh từ đặc biệt đuôi “ive” 
(Học thuộc lòng 4 từ hay xuất hiện trong TOEIC)
- Objective: Mục tiêu, khách quan (n, adj) 
- Alternative: Sự thay thế, có thể thay thế (n, adj) 
- Representative: Người đại diện (n) 
- Initiative: Sáng kiến (n)

III. BÀI TẬP THỰC HÀNH (PART 5)

1. The effects of affordable housing ________ in rural areas will be discussed at the conference.
A. develops
B. developing
C. development
D. developed
| Ans: C
Gợi ý: "affordable housing (n)" (cụm danh từ). Hậu tố -ment là danh từ của develop.

2. Even if residents in the area have shown strong ________ to the project, the city government may not be hesitant to conduct it.
A. resisting
B. resistant
C. resisted
D. resistance
| Ans: D
Gợi ý: "strong" là tính từ (adj), cần danh từ (N) đứng sau để bổ nghĩa.

3. A new schedule has been proposed as an ________ to the existing one in order to meet the deadline.
A. alternative
B. alternatives
C. alternatively
D. alternativeness
| Ans: A
Gợi ý: mạo từ "an" báo hiệu bắt đầu cụm danh từ số ít.

4. Our firm received ________ from numerous clients for our excellent work over the past twenty years.
A. compliment
B. complimented
C. compliments
D. complimentary
| Ans: C
Gợi ý: "received" là ngoại động từ, cần tân ngữ (danh từ) đứng sau.

5. You can find whatever office ________ you need in the storage area on the basement floor.
A. supply
B. supplies
C. supplied
D. supplier
| Ans: B
Gợi ý: "office supplies" là cụm danh từ ghép nghĩa là đồ dùng văn phòng.

6. ________ of the survey revealed distinct difference between the two proposed projects.
A. Analyst
B. Analysis
C. Analyze
D. Analytical
| Ans: B
Gợi ý: "The ________ of the survey" dùng danh từ làm chủ ngữ. Analysis (sự phân tích).

7. In a telephone interview, the Traxton Ltd. CEO said that ________ of the merger with Bell Corporation would be announced soon.
A. detail
B. details
C. detailed
D. detailing
| Ans: B
Gợi ý: Cấu trúc N1 of N2. "details (n)" là các chi tiết.

8. The company's management has a firm belief that its strategic direction is sound and will continue to exceed shareholder ________.
A. expect
B. expected
C. expectations
D. expectedly
| Ans: C
Gợi ý: "shareholder expectations" (cụm danh từ) - sự kỳ vọng của cổ đông.

9. The ________ for the research team are asked to wait in room 203 for their interviews.
A. applicants
B. application
C. applies
D. applied
| Ans: A
Gợi ý: Sau "The" là danh từ. Động từ "are" số nhiều nên cần danh từ số nhiều "applicants".

10. According to a recent survey conducted by a travel agency, a great ________ of respondents prefer to travel to familiar destinations than to unknown places.
A. major
B. majored
C. majoring
D. majority
| Ans: D
Gợi ý: Cụm từ "a great majority of" nghĩa là đại đa số.`,
      exercises: [],
    },
    {
      id: 'basic_3',
      title: 'Tính từ, Nghe Part 1',
      subtitle: 'Adjective & Listening Part 1',
      icon: 'color-palette-outline',
      content: `TÍNH TỪ, NGHE PART 1

I. TÍNH TỪ (ADJECTIVE)
Định nghĩa: Tính từ là từ dùng để mô tả đặc điểm, trạng thái và tính chất của sự vật, con người. Vai trò của Tính từ là bổ sung ý nghĩa cho Danh từ.

1. Vị trí và dấu hiệu nhận biết

Vị trí 1: Nằm trong cụm danh từ
Tính từ đứng trước danh từ để bổ sung ý nghĩa cho danh từ đó.
Cấu trúc: Adj + N.
Ex: a smart boy, a careful boy, a handsome boy.

Vị trí 2: Đứng sau động từ To-be và các động từ nối (Linking verbs)
Tính từ mô tả đặc điểm của Chủ ngữ.
Cấu trúc: S + be + Adj.
Ex: My teacher is beautiful.

Các nhóm Linking verbs thường gặp:
- Nhóm giác quan: feel (cảm thấy), look (trông có vẻ), taste (có vị), smell (có mùi)...
Ex: This problem looks difficult to solve.
- Nhóm quan điểm: seem (có vẻ), appear (dường như)...
Ex: You seem happy.
- Nhóm chuyển đổi/giữ nguyên trạng thái:
	Chuyển đổi:	turn, get, become (trở nên)
	Giữ nguyên:	remain, stay (vẫn, giữ nguyên)
Ex: Energy prices might remain high.

Vị trí 3: Trường hợp đặc biệt (Ngoại động từ + O + Adj)
Cấu trúc: Find / Deem / Keep / Remain / Make + O + Adj.
- Find: Cho rằng, nhận thấy.
- Deem: Tưởng rằng.
- Keep / Remain: Giữ.
- Make: Khiến, làm.
Ex: I find this dress beautiful. (Tôi thấy chiếc đầm này đẹp).

II. TRÌNH TỰ ƯU TIÊN KHI CHỌN TÍNH TỪ
Khi nhận diện được chỗ trống cần chọn tính từ (ADJ), bạn nên làm theo trình tự sau:
- ƯU TIÊN 1: Chọn tính từ gốc hoặc các đuôi: -ful, -al, -ble, -ic, -ive, -ous.
- ƯU TIÊN 2: Lấy Trạng từ bỏ đuôi "-ly" thành tính từ (Adv - ly = Adj).
- ƯU TIÊN 3: Chọn tính từ đuôi "-ed" hoặc "-ing".

III. CÁC TRƯỜNG HỢP ĐẶC BIỆT CẦN LƯU Ý
1. Một số tính từ có đuôi "-ly" dễ nhầm với Trạng từ
Tiếng Anh	Nghĩa tiếng Việt
Friendly	Thân thiện
Costly	Đắt tiền
Likely	Có khả năng
Untimely	Không đúng lúc
Timely	Xảy ra đúng lúc
Weekly	Hàng tuần
Hourly	Liên tục, hàng giờ

IV. LUYỆN TẬP PART 5

1. We select the hotel in our trip to Mui Ne because the rooms are ________.
A. comfortable
B. comfort
C. comfortably
D. comforts
| Ans: A
Gợi ý: Sau to-be là tính từ (comfortable).

2. Amazon is looking for ________ ideas from its employees that could capture the interest of customers.
A. create
B. creativity
C. creation
D. creative
| Ans: D
Gợi ý: Cần tính từ (creative) đứng trước để bổ nghĩa cho danh từ "ideas".

3. Instead of driving to work, John has found out a more ________ way to travel in order to save money.
A. economical
B. economically
C. economic
D. economist
| Ans: A
Gợi ý: Economical (tiết kiệm), Economic (thuộc về kinh tế). Ở đây cần nghĩa "tiết kiệm".

4. It is ________ for a teacher to compare one student's work with another.
A. appropriate
B. inappropriate
C. inappropriately
D. inappropriateness
| Ans: A
Gợi ý: Cấu trúc "It is + adj + for someone to do something".

5. Stewart Packaging company plans to hire ________ workers because of the increased production quota this month.
A. additional
B. addition
C. additionally
D. additions
| Ans: A
Gợi ý: Tính từ (additional) bổ nghĩa cho danh từ "workers".

6. While Jason found the proposal from the other company ________, he ultimately turned it down to keep the relationship with his original partner company.
A. attraction
B. attractive
C. attracted
D. attractively
| Ans: B
Gợi ý: Cấu trúc "find + object + adj" (nhận thấy cái gì đó như thế nào).

7. As the cost of fuel was rising continually, the company experienced an ________ need to improve its delivery system.
A. increase
B. increases
C. increasing
D. increasingly
| Ans: C
Gợi ý: "increasing need" (nhu cầu đang ngày càng tăng).

8. All claims must be dealt with in a professional and ________ manner.
A. timetable
B. timely
C. timing
D. time
| Ans: B
Gợi ý: "timely" là tính từ (hợp thời, kịp lúc), bổ nghĩa cho danh từ "manner".`,
      exercises: [],
    },
  ],
};

// ============================================================
// NGỮ PHÁP TOEIC — chia theo Part
// ============================================================
export const TOEIC_GRAMMAR: GrammarCategory[] = [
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
        content: `Dấu hiệu: Câu hỏi bắt đầu bằng "Who".

💡 ĐÁP ÁN THƯỜNG ĐÚNG:
• Tên người cụ thể.
• Chức vụ/Nghề nghiệp (Manager, Assistant...).
• Tên phòng ban (Accounting, HR...).
• Đại từ nhân xưng (I, He, She...), đại từ bất định (Anyone...).
• Cụm từ "The one...", "The person outside".

⚠️ BẪY THƯỜNG GẶP:
• Lặp từ, đồng âm (Who/How).
• Trả lời Yes/No (TUYỆT ĐỐI KHÔNG CHỌN).`,
      },
      {
        id: 'toeic_2_wh_where',
        title: 'Câu hỏi: WHERE',
        subtitle: 'Hỏi về nơi chốn, vị trí',
        content: `Dấu hiệu: Câu hỏi bắt đầu bằng "Where".

💡 ĐÁP ÁN THƯỜNG ĐÚNG:
• Giới từ + nơi chốn (In/At/On...).
• Từ chỉ vị trí (Next to, Beside...).
• Chỉ đường (Go straight, turn left...).
• Gián tiếp: "On the map", "Check the directory".

⚠️ BẪY THƯỜNG GẶP:
• Trả lời bằng thời gian (When).
• Từ đồng âm (Where/Wear).
• Trả lời Yes/No.`,
      },
      {
        id: 'toeic_2_wh_when',
        title: 'Câu hỏi: WHEN',
        subtitle: 'Hỏi về thời gian, thời điểm',
        content: `Dấu hiệu: Câu hỏi bắt đầu bằng "When".

💡 ĐÁP ÁN THƯỜNG ĐÚNG:
• Mốc thời gian (In/At/On...).
• Thời gian tương đối (After/Before/By the end of...).
• Cụm từ: "No later than", "Not until", "As soon as".

⚠️ BẪY THƯỜNG GẶP:
• Trả lời bằng nơi chốn (Where).
• Nhầm lẫn thì (Quá khứ/Tương lai).
• Trả lời Yes/No.`,
      },
      {
        id: 'toeic_2_wh_why',
        title: 'Câu hỏi: WHY',
        subtitle: 'Hỏi về lý do, nguyên nhân',
        content: `Dấu hiệu: Câu hỏi bắt đầu bằng "Why".

💡 ĐÁP ÁN THƯỜNG ĐÚNG:
• Bắt đầu bằng: Because, Since, As, Now that.
• Do nguyên nhân: Because of, Due to.
• Mục đích: To + V, In order to.
• Gián tiếp: Giải thích tình huống.

⚠️ BẪY THƯỜNG GẶP:
• "Because" nhưng lý do không liên quan.
• Trả lời Yes/No.`,
      },
      {
        id: 'toeic_2_wh_what_which',
        title: 'Câu hỏi: WHAT/WHICH',
        subtitle: 'Hỏi về vật, thông tin cụ thể',
        content: `💡 ĐÁP ÁN THƯỜNG ĐÚNG:
• Danh từ chỉ vật/thông tin.
• Which one -> Trả lời có "one".
• What color -> Trả lời màu sắc.

🎯 TỪ KHÓA ƯU TIÊN:
Memo, agenda, schedule, notice, summary, instruction, manual.

⚠️ LUẬT VÀNG:
Không chọn Yes/No cho câu hỏi W-How.`,
      },
      {
        id: 'toeic_2_how',
        title: 'Câu hỏi: HOW',
        subtitle: 'Cách thức, số lượng, khoảng cách',
        content: `💡 CÁC DẠNG HOW:
• How (cách thức): By + V-ing, phương tiện.
• How much (giá): Giá tiền, "Depends on...".
• How many (lượng): Con số, "A dozen", "Several".
• How long (khoảng t.gian): Since/For, "It takes...".
• How far (khoảng cách): Units (km, miles), "Walking distance".
• How often (tần suất): Once/Twice, Adv tần suất.`,
      },
      {
        id: 'toeic_2_or_tag',
        title: 'LỰA CHỌN (OR) & CÂU HỎI ĐUÔI',
        subtitle: 'Choice & Tag Questions',
        content: `💡 LỰA CHỌN (OR):
• LUẬT: Không chọn Yes/No/OK/Sure.
• ĐÁP ÁN: Chọn 1 trong 2, "Both", "Either", "Neither".

💡 CÂU HỎI ĐUÔI (TAG):
• Quy tắc: Ưu tiên chọn Yes/No.`,
      },
      {
        id: 'toeic_2_yes_no_suggestion',
        title: 'YES/NO & LỜI GỢI Ý',
        subtitle: 'Yes/No & Suggestions',
        content: `💡 CÂU HỎI YES/NO:
• Ưu tiên chọn Yes/No.

💡 LỜI GỢI Ý (SUGGESTION):
• Đồng ý: Of course, Certainly, Sounds great.
• Từ chối: No thanks, I'm afraid..., Unfortunately.
• Do dự: "I'm not sure", "I haven't decided yet".`,
      },
      {
        id: 'toeic_2_statement',
        title: 'CÂU TRẦN THUẬT (STATEMENT)',
        subtitle: 'Câu kể, không phải câu hỏi',
        content: `💡 CÁCH PHẢN HỒI:
• Câu hỏi ngược lại.
• Câu cầu khiến (Please...).
• Đồng tình/Phản đối (Yes/No).`,
      },
    ],
  },
];

export const ALL_CATEGORIES = [BASIC_GRAMMAR, ...TOEIC_GRAMMAR];