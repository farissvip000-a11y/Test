/* APEX SOCIAL (v5.149) — Phase 1 client: Google sign-in, profiles, friends, notifications.
 * Optional module: loads only when the user opens it (see index.html).
 * No external libraries: plain fetch to Supabase Auth and PostgREST RPC.
 * Uses the ANON key only. Never put the service_role key here. */
(function () {
  'use strict';
  if (window.ApexSocial) return;

  var LS = { session: 'apex_social_session', verifier: 'apex_social_verifier', queue: 'apex_social_queue', muted: 'apex_social_muted' };
  // Actions that are safe to send later: friend/block actions (idempotent server-side) + chat sends
  // (each carries a client id so a retry can never create a second copy).
  var QUEUED = { send_friend_request: 1, respond_request: 1, cancel_request: 1, remove_friend: 1, block_user: 1, unblock_user: 1, send_dm: 1, send_tribe_msg: 1, send_group_msg: 1 };
  var MSG_FNS = { send_dm: 1, send_tribe_msg: 1, send_group_msg: 1 };
  var MAX_MSG = 1000; // mirrors the textarea maxlength; enforced again before send/queue
  var MAX_AVATAR_IN = 10 * 1024 * 1024; // reject huge inputs before decoding them
  var QUEUE_MAX = 100;
  var BUCKET = 'avatars';

  var S = {
    title: ['APEX SOCIAL', 'APEX SOCIAL'],
    disabled: ['الميزة غير مفعّلة. أضف رابط Supabase والمفتاح العام في social-config.js (راجع SETUP-social.md).', 'Not configured. Add the Supabase URL and anon key in social-config.js (see SETUP-social.md).'],
    guest: ['أنت تستخدم التطبيق كضيف. كل شيء يعمل بدون حساب، والحساب اختياري.', 'You are using the app as a guest. Everything works without an account; an account is optional.'],
    login: ['تسجيل الدخول بحساب Google', 'Sign in with Google'],
    logout: ['تسجيل الخروج', 'Sign out'],
    close: ['إغلاق', 'Close'],
    tabProfile: ['ملفي', 'Profile'], tabFriends: ['الأصدقاء', 'Friends'], tabRequests: ['الطلبات', 'Requests'],
    tabSearch: ['بحث', 'Search'], tabSettings: ['الخصوصية', 'Settings'],
    tabAdmin: ['الإدارة', 'Admin'], adminTitle: ['البلاغات المفتوحة', 'Open reports'],
       adminEmpty: ['لا توجد بلاغات مفتوحة', 'No open reports'], adminMsg: ['بلاغ عن رسالة', 'Message report'],
       adminUser: ['بلاغ عن حساب', 'Account report'], adminBy: ['أبلغ', 'Reported by'], adminOn: ['ضد', 'Against'],
       adminReason: ['السبب', 'Reason'], adminHide: ['إخفاء الرسالة', 'Hide message'],
       adminDismiss: ['تجاهل البلاغ', 'Dismiss'], adminDone: ['تم', 'Done'],
       offBadge: ['بدون إنترنت', 'Offline'], online: ['متصل', 'Online'],
    loading: ['جارٍ التحميل…', 'Loading…'],
    queued: ['تم الحفظ، وسيُرسل عند عودة الإنترنت', 'Saved; will send when back online'],
    saved: ['تم الحفظ', 'Saved'], done: ['تم', 'Done'], copied: ['تم النسخ', 'Copied'],
    generic: ['حدث خطأ، حاول مرة أخرى', 'Something went wrong, try again'],
    name: ['الاسم', 'Name'], username: ['اسم المستخدم', 'Username'], apexId: ['APEX ID', 'APEX ID'],
    specialty: ['التخصص', 'Specialty'], university: ['الجامعة', 'University'], batch: ['سنة الدفعة', 'Batch year'],
    save: ['حفظ', 'Save'], copy: ['نسخ', 'Copy'], photo: ['تغيير الصورة', 'Change photo'],
    friends: ['أصدقاء', 'Friends'], points: ['نقاط', 'Points'], wins: ['انتصارات', 'Wins'], level: ['المستوى', 'Level'],
    noFriends: ['لا يوجد أصدقاء بعد. ابحث عن زملائك من تبويب بحث.', 'No friends yet. Find classmates in the Search tab.'],
    remove: ['إزالة', 'Remove'], block: ['حظر', 'Block'], report: ['إبلاغ', 'Report'],
    accept: ['قبول', 'Accept'], reject: ['رفض', 'Decline'], cancel: ['إلغاء', 'Cancel'],
    incoming: ['طلبات واردة', 'Incoming requests'], outgoing: ['طلبات مرسلة', 'Sent requests'],
    notifs: ['الإشعارات', 'Notifications'], markRead: ['تعليم كمقروء', 'Mark as read'],
    noNotifs: ['لا توجد إشعارات', 'No notifications'], noReq: ['لا توجد طلبات', 'No requests'],
    nReq: ['أرسل لك طلب صداقة', 'sent you a friend request'], nAcc: ['قبل طلب صداقتك', 'accepted your friend request'],
    searchPh: ['الاسم أو اسم المستخدم أو APEX ID', 'Name, username or APEX ID'],
    search: ['بحث', 'Search'], add: ['إضافة', 'Add'], sent: ['تم إرسال الطلب', 'Request sent'],
    noResults: ['لا نتائج', 'No results'],
    showOnline: ['أظهر حالة "متصل" للأصدقاء', 'Show "online" status to friends'],
    showSeen: ['أظهر آخر نشاط للأصدقاء', 'Show last activity to friends'],
    blockedTitle: ['المحظورون', 'Blocked users'], unblock: ['إلغاء الحظر', 'Unblock'], noBlocked: ['لا يوجد محظورون', 'No blocked users'],
    reason: ['اكتب سبب البلاغ (5 أحرف على الأقل)', 'Reason (at least 5 characters)'], reported: ['تم إرسال البلاغ', 'Report sent'],
    delTitle: ['حذف الحساب', 'Delete account'],
    delWarn: ['يحذف الحساب وبياناته الاجتماعية من الخادم. بيانات الدراسة على جهازك لا تتأثر. اكتب DELETE للتأكيد.', 'Deletes your account and social data from the server. Study data on your device is not affected. Type DELETE to confirm.'],
    delBtn: ['حذف الحساب نهائياً', 'Delete account permanently'],
    guestNote: ['بيانات الدراسة تبقى على جهازك في هذه المرحلة ولا تُرفع للخادم.', 'In this phase, study data stays on your device and is not uploaded.'],
    inviteTxt: ['أضفني في APEX SOCIAL بالكود: ', 'Add me on APEX SOCIAL with code: '], invite: ['نسخ رسالة الدعوة', 'Copy invite message'],
    lastSeen: ['آخر نشاط', 'Last seen'], onlineNow: ['متصل الآن', 'Online now'],
    signedAs: ['مسجّل كـ', 'Signed in as'], pending: ['معلّق', 'Pending'],
    retry: ['إعادة المحاولة', 'Retry'],
    join: ['انضمام', 'Join'], kind: ['النوع', 'Type'],
    tabChallenges: ['التحديات', 'Challenges'],
    chNew: ['تحدي جديد', 'New challenge'], chJoin: ['انضم بكود تحدي', 'Join with a code'],
    chList: ['تحدياتي', 'My challenges'], chBadges: ['شاراتي', 'My badges'], chNoBadges: ['لا توجد شارات بعد', 'No badges yet'],
    chNone: ['لا توجد تحديات بعد', 'No challenges yet'], chStart: ['ابدأ', 'Start'], chResults: ['النتائج', 'Results'],
    chInvited: ['دعوة مواجهة', 'Head-to-head invite'], chFinished: ['انتهيت — الدرجة', 'Finished — score'],
    chClosed: ['انتهى الوقت', 'Closed'], chOpen: ['متاح', 'Open'], chDone: ['تم التسليم', 'Submitted'],
    chSubmit: ['إنهاء وتسليم', 'Submit'], chConfirm: ['هل تريد تسليم الإجابات الآن؟', 'Submit your answers now?'],
    chCreate: ['إنشاء التحدي', 'Create challenge'], chTitle: ['عنوان التحدي', 'Challenge title'],
    chSubjectF: ['المادة (اختياري)', 'Subject (optional)'], chDays: ['المدة بالأيام (1 إلى 7)', 'Duration in days (1-7)'],
    chMinutes: ['وقت الحل بالدقائق', 'Time limit in minutes'], chFriend: ['اختر صديقاً للمواجهة', 'Choose a friend'],
    chQuestions: ['كل سؤال في سطر: السؤال | خيار | خيار | رقم الإجابة الصحيحة', 'One question per line: question | option | option | correct number'],
    chCode: ['كود التحدي', 'Challenge code'], chBack: ['رجوع', 'Back'], chLeader: ['الترتيب', 'Leaderboard'],
    chReview: ['مراجعة الأسئلة', 'Review'], chWaiting: ['بانتظار باقي المشاركين', 'Waiting for other players'],
    kDaily: ['يومي', 'Daily'], kSubject: ['بالمادة', 'By subject'], kWeekly: ['أسبوعي', 'Weekly'], kDuel: ['مواجهة مباشرة', 'Head-to-head'],
    kTeam: ['تحدي جماعي', 'Team goal'], kReview: ['مراجعة', 'Review'],
    tGoalTarget: ['الهدف الجماعي (عدد الإجابات الصحيحة للفريق)', 'Team target (total correct answers)'],
    chReviewBtn: ['مراجعة أخطائي', 'Review my mistakes'], chLeagueBtn: ['ترتيب الأسبوع', 'Weekly league'],
    chMonthBtn: ['ترتيب الشهر', 'Monthly league'], chImproveBtn: ['ترتيب التحسّن', 'Improvement board'],
    chTeamBtn: ['تقدم الفريق', 'Team progress'], chTeamProg: ['تقدم الفريق', 'Team progress'],
    pts: ['نقطة', 'pts'], chSubjectQ: ['المادة (اختياري)', 'Subject (optional)'],
    chImprovedTxt: ['من أول تحدي لآخر تحدي', 'First to latest challenge'],
    chImport: ['استيراد من امتحاناتي', 'Import from my exams'],
    chImportTitle: ['اختر حزمة امتحان', 'Choose an exam pack'],
    chImportNone: ['لا توجد امتحانات بعد. أنشئ امتحاناً من تبويب الامتحانات.', 'No exams yet. Create one in the Exams tab.'],
    chUsable: ['أسئلة صالحة', 'usable questions'], chPick: ['اختيار', 'Pick'],
    chImported: ['تم اختيار', 'Selected'], chClearImp: ['إلغاء الاختيار', 'Clear'],
    chImportFail: ['تعذّر قراءة الامتحانات. افتح صفحة APEX SOCIAL من القائمة ثم حاول مرة أخرى.', 'Could not read exams. Open the APEX SOCIAL page from the menu and try again.'],
    tabTribe: ['القبيلة', 'Tribe'],
    trCreate: ['إنشاء قبيلة', 'Create a tribe'], trName: ['اسم القبيلة', 'Tribe name'],
    trDesc: ['الوصف (اختياري)', 'Description (optional)'], trLogo: ['الشعار (إيموجي)', 'Logo (emoji)'],
    trMax: ['الحد الأقصى للأعضاء', 'Max members'], trJoinMode: ['طريقة الانضمام', 'How to join'],
    jmOpen: ['مفتوحة', 'Open'], jmRequest: ['بطلب', 'By request'], jmInvite: ['بالدعوة فقط', 'Invite only'],
    trSearch: ['ابحث عن قبيلة', 'Search tribes'], trJoinBtn: ['انضم', 'Join'], trRequest: ['طلب انضمام', 'Request'],
    trRanking: ['ترتيب القبائل (7 أيام)', 'Tribe ranking (7 days)'], trMembers: ['الأعضاء', 'Members'],
    trRequests: ['طلبات الانضمام', 'Join requests'], trInvites: ['دعوات القبيلة', 'Tribe invites'],
    trInviteFriend: ['ادعُ صديقاً', 'Invite a friend'], trLeave: ['مغادرة القبيلة', 'Leave tribe'],
    trTransfer: ['نقل القيادة', 'Transfer leadership'], trRemove: ['إخراج', 'Remove'],
    trRoleLeader: ['قائد', 'Leader'], trRoleDeputy: ['نائب', 'Deputy'], trRoleMod: ['مشرف', 'Moderator'], trRoleMember: ['عضو', 'Member'],
    trPoints: ['نقاط الأسبوع', 'points this week'], trNone: ['لست في قبيلة. أنشئ واحدة أو انضم لقبيلة.', 'You are not in a tribe. Create one or join one.'],
    trRequested: ['تم إرسال طلب الانضمام', 'Join request sent'], trJoined: ['انضممت للقبيلة', 'You joined the tribe'],
    trConfirmLeave: ['هل تريد مغادرة القبيلة؟', 'Leave the tribe?'], trConfirmRemove: ['إخراج هذا العضو؟', 'Remove this member?'],
    trConfirmTransfer: ['نقل القيادة لهذا العضو؟', 'Transfer leadership to this member?'],
    tabChat: ['الرسائل', 'Messages'], chatOpen: ['فتح', 'Open'], chatTribe: ['محادثة القبيلة', 'Tribe chat'],
    chatNoTribe: ['انضم لقبيلة لتفتح محادثتها', 'Join a tribe to open its chat'],
    chatFriends: ['محادثات الأصدقاء', 'Friend chats'], chatNoFriends: ['أضف أصدقاء لتبدأ محادثة', 'Add friends to start chatting'],
    chatType: ['اكتب رسالتك...', 'Type a message...'], chatSend: ['إرسال', 'Send'], chatDelete: ['حذف', 'Delete'],
    chatDeleted: ['تم حذف هذه الرسالة', 'This message was deleted'], chatConfirmDel: ['حذف هذه الرسالة؟', 'Delete this message?'],
    modeClassic: ['كلاسيكي', 'Classic'], modeSpeed: ['سرعة', 'Speed'],
    modeHard: ['صعوبة', 'Difficulty'], modeStreak: ['سلسلة', 'Streak'],
    modeClassicD: ['10 نقاط لكل إجابة صحيحة', '10 points per correct answer'],
    modeSpeedD: ['مكافأة لمن يخلص أسرع', 'Bonus for finishing faster'],
    modeHardD: ['الأسئلة الصعبة تعطي نقاطاً أكثر', 'Harder questions give more points'],
    chMode: ['نمط التحدي', 'Challenge mode'], chModeLbl: ['النمط', 'Mode'],
    chatReport: ['إبلاغ', 'Report'],
    mute: ['كتم', 'Mute'], unmute: ['إلغاء الكتم', 'Unmute'],
    mutedTitle: ['المكتومون', 'Muted users'], noMuted: ['لا يوجد مكتومون', 'No muted users'],
    mutedMsg: ['رسالة من مستخدم مكتوم', 'Message from a muted user'], showAnyway: ['إظهار', 'Show'],
    pendingMsg: ['جارٍ الإرسال…', 'Sending…'], queuedMsg: ['سيُرسل عند عودة الإنترنت', 'Will send when back online'],
    tabGroups: ['المجموعات', 'Groups'], grNew: ['مجموعة جديدة', 'New group'], grJoinCode: ['انضم بكود المجموعة', 'Join with a group code'],
    grJoin: ['انضم', 'Join'], grMy: ['مجموعاتي', 'My groups'], grNone: ['لست في مجموعة بعد', 'You are not in a group yet'],
    grSearchPh: ['ابحث عن مجموعة عامة', 'Search public groups'], grCreate: ['إنشاء المجموعة', 'Create group'],
    grName: ['اسم المجموعة', 'Group name'], grDesc: ['الوصف (اختياري)', 'Description (optional)'],
    grKind: ['نوع المجموعة', 'Group type'], grPub: ['عامة (يراها الجميع ويدخلها أي شخص)', 'Public (anyone can join)'],
    grPriv: ['خاصة (تدخل بالكود فقط)', 'Private (join with code only)'], grSubject: ['المادة (اختياري)', 'Subject (optional)'],
    grMax: ['الحد الأقصى للأعضاء', 'Max members'], grCode: ['كود الانضمام', 'Join code'],
    grMembers: ['الأعضاء', 'Members'], grLeave: ['مغادرة المجموعة', 'Leave group'], grDelete: ['حذف', 'Delete'],
    grPin: ['تثبيت', 'Pin'], grUnpin: ['إلغاء التثبيت', 'Unpin'], grSend: ['إرسال', 'Send'], grType: ['اكتب رسالة للمجموعة...', 'Write to the group...'],
    grNoMsgs: ['لا توجد رسائل بعد', 'No messages yet'], grRemove: ['إخراج', 'Remove'],
    grRoleOwner: ['المالك', 'Owner'], grRoleAdmin: ['مشرف', 'Admin'], grRoleMember: ['عضو', 'Member'],
    grConfirmLeave: ['هل تريد مغادرة المجموعة؟', 'Leave the group?'], grCopied: ['تم نسخ الكود', 'Code copied'],
    warTitle: ['منافسات القبائل', 'Tribe wars'], warWinner: ['الفوز', 'Winner'], warDraw: ['تعادل', 'Draw'], warNew: ['تحدي قبيلة', 'Challenge a tribe'],
    warPick: ['اختر القبيلة المنافسة', 'Pick the opposing tribe'], warSearchPh: ['ابحث باسم القبيلة', 'Search tribe name'],
    warStart: ['موعد البداية (بعد ساعة على الأقل)', 'Start time (at least 1 hour from now)'],
    warMinutes: ['مدة المنافسة بالدقائق (5 إلى 120)', 'Duration in minutes (5-120)'],
    warAccept: ['قبول التحدي', 'Accept'], warDecline: ['رفض', 'Decline'], warPlay: ['ابدأ', 'Play'],
    warResults: ['النتيجة', 'Result'], warNone: ['لا توجد منافسات بعد', 'No tribe wars yet'],
    warScore: ['مجموع الإجابات الصحيحة', 'Total correct answers'], warSent: ['تم إرسال التحدي', 'Challenge sent'],
    warAccepted: ['تم قبول التحدي', 'Challenge accepted'], warWindow: ['خارج وقت المنافسة', 'Outside the war window'],
    warDoneMine: ['لقد أجبت في هذه المنافسة', 'You already answered this war'],
    bFirst: ['أول تحدي', 'First challenge'], bFive: ['5 تحديات', '5 challenges'], bPerfect: ['علامة كاملة', 'Perfect score'], bDuel: ['فوز في مواجهة', 'Duel win']
  };

  var ERR = {
    rate_limited: ['طلبات كثيرة، جرّب بعد قليل', 'Too many requests, try again later'],
    forbidden: ['لا تملك صلاحية لهذا الإجراء', 'You do not have permission for this action'],
    server_error: ['الخادم مشغول، حاول بعد قليل', 'Server busy, try again shortly'],
    msg_empty: ['اكتب رسالة أولاً', 'Type a message first'],
    msg_too_long: ['الرسالة طويلة جداً (الحد 1000 حرف)', 'Message too long (1000 characters max)'],
    avatar_type: ['اختر صورة JPG أو PNG أو WebP', 'Choose a JPG, PNG or WebP image'],
    avatar_dims: ['أبعاد الصورة كبيرة جداً', 'Image dimensions are too large'],
    queue_full: ['عندك إجراءات معلّقة كثيرة، اتصل بالإنترنت أولاً', 'Too many pending actions — reconnect first'],
    username_taken: ['اسم المستخدم مستخدم بالفعل', 'Username is already taken'],
    invalid_name: ['الاسم لازم يكون بين 2 و40 حرف', 'Name must be 2 to 40 characters'],
    invalid_username: ['اسم المستخدم: أحرف إنجليزية وأرقام و_ فقط (3 إلى 20)', 'Username: English letters, digits and _ only (3-20)'],
    invalid_avatar: ['الصورة غير صالحة', 'Invalid image'],
    avatar_too_large: ['الصورة كبيرة حتى بعد الضغط', 'Image is too large even after resizing'],
    invalid_batch: ['سنة الدفعة غير صحيحة', 'Invalid batch year'],
    query_too_short: ['اكتب 3 أحرف على الأقل للبحث', 'Type at least 3 characters'],
    request_not_allowed: ['لا يمكن إرسال الطلب', 'Request not allowed'],
    already_related: ['العلاقة موجودة بالفعل', 'Already connected or pending'],
    too_many_pending: ['عندك طلبات معلّقة كثيرة', 'Too many pending requests'],
    not_found: ['غير موجود أو تغيّر', 'Not found or changed'],
    not_authenticated: ['سجّل الدخول أولاً', 'Please sign in first'],
    session_expired: ['انتهت الجلسة، سجّل الدخول مرة أخرى', 'Your session expired — please sign in again'],
    confirmation_required: ['اكتب DELETE للتأكيد', 'Type DELETE to confirm'],
    offline: ['لا يوجد إنترنت', 'No internet connection'],
    invalid_kind: ['نوع التحدي غير صحيح', 'Invalid challenge type'],
    invalid_closes_at: ['مدة التحدي لازم تكون بين يوم و7 أيام', 'Duration must be 1 to 7 days'],
    invalid_time_limit: ['وقت الحل لازم يكون بين 1 و60 دقيقة', 'Time limit must be 1 to 60 minutes'],
    invalid_questions: ['أضف من سؤال إلى 20 سؤال', 'Add 1 to 20 questions'],
    invalid_question: ['تحقق من الأسئلة: كل سؤال يحتاج خيارين إلى 4 خيارات ورقم إجابة صحيح', 'Check the questions: each needs 2-4 options and a valid correct number'],
    invite_required: ['اختر صديقاً للمواجهة', 'Choose a friend for the duel'],
    not_friends: ['لازم يكون صديقك مقبولاً', 'The friend must be an accepted friend'],
    invite_only: ['هذا التحدي بالدعوة فقط', 'This challenge is invite-only'],
    full: ['التحدي وصل للحد الأقصى من المشاركين', 'This challenge is full'],
    closed: ['انتهى وقت هذا التحدي', 'This challenge has closed'],
    not_started: ['ابدأ التحدي أولاً', 'Start the challenge first'],
    time_over: ['انتهى وقت الحل، والإجابات لم تُحسب', 'Time is over; answers were not counted'],
    already_submitted: ['سبق تسليم هذا التحدي', 'Already submitted'],
    not_a_member: ['أنت لست مشاركاً في هذا التحدي', 'You are not a participant'],
    not_finished: ['سلّم التحدي لترى النتائج', 'Submit the challenge to see results'],
    bad_answers: ['تعذّر إرسال الإجابات', 'Could not send answers'],
    nothing_to_review: ['لا توجد أخطاء للمراجعة بعد', 'Nothing to review yet'],
    invalid_target: ['الهدف الجماعي لازم يكون بين 5 و100000', 'Team target must be 5 to 100000'],
    not_team_goal: ['هذا ليس تحدياً جماعياً', 'This is not a team goal'],
    name_taken: ['اسم القبيلة مستخدم بالفعل', 'Tribe name is taken'],
    already_in_tribe: ['أنت في قبيلة بالفعل', 'You are already in a tribe'],
    invalid_max: ['الحد الأقصى بين 2 و200', 'Max members must be 2 to 200'],
    invalid_join_mode: ['طريقة انضمام غير صحيحة', 'Invalid join mode'],
    invite_only: ['هذه القبيلة بالدعوة فقط', 'This tribe is invite-only'],
    tribe_full: ['القبيلة ممتلئة', 'The tribe is full'],
    too_many_requests: ['عندك طلبات انضمام كثيرة معلقة', 'Too many pending join requests'],
    transfer_leadership_first: ['انقل القيادة قبل المغادرة', 'Transfer leadership before leaving'],
    not_in_tribe: ['لست في قبيلة', 'You are not in a tribe'],
    invalid_role: ['دور غير صحيح', 'Invalid role'],
    query_too_long: ['نص البحث طويل', 'Search text is too long'],
    not_allowed: ['ليست لديك صلاحية لهذا', 'You are not allowed to do this'],
    invalid_message: ['الرسالة فارغة أو طويلة (حد 1000 حرف)', 'Message is empty or too long (1000 max)'],
    invalid_reason: ['سبب البلاغ لازم يكون 5 أحرف على الأقل', 'Reason must be at least 5 characters'],
    too_many_groups: ['وصلت للحد الأقصى من المجموعات (10)', 'You reached the limit of 10 groups'],
    group_full: ['المجموعة ممتلئة', 'The group is full'],
    transfer_ownership_first: ['لا يمكن مغادرة المجموعة وفيها أعضاء، احذفها أو انتظر أن يبقى مالكها وحده', 'You cannot leave while others are in the group'],
    invalid_max_group: ['الحد الأقصى بين 2 و500', 'Max members must be 2 to 500'],
    invalid_start: ['موعد البداية لازم يكون خلال 7 أيام', 'Start must be within 7 days'],
    too_late: ['بدأ التحدي بالفعل', 'The war already started'],
    not_in_window: ['خارج وقت المنافسة', 'Outside the war window'],
    invalid_target: ['اختر قبيلة صحيحة', 'Pick a valid tribe']
  };

  var CSS = '.asx-overlay{position:fixed;inset:0;z-index:9000;background:rgba(2,6,23,.72);display:flex;align-items:flex-end;justify-content:center}' +
    '.asx-overlay[hidden]{display:none}' +
    '.asx-sheet{width:100%;max-width:560px;max-height:92vh;display:flex;flex-direction:column;background:#0f1733;color:#e8ecff;border:1px solid #7c3aed;border-radius:18px 18px 0 0;box-shadow:0 -8px 30px rgba(124,58,237,.35);padding-bottom:env(safe-area-inset-bottom,0px)}' +
    '.asx-head{display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid #2a3766}' +
    '.asx-head strong{color:#f5c542;letter-spacing:.5px}' +
    '.asx-net{margin-inline-start:auto;font-size:12px;color:#94a3b8}' +
    '.asx-x{background:none;border:0;color:#e8ecff;font-size:24px;cursor:pointer;padding:0 6px}' +
    '.asx-content{overflow:auto;padding:12px 14px 18px;display:flex;flex-direction:column;gap:12px}' +
    '.asx-tabs{display:flex;gap:6px;flex-wrap:wrap}' +
    '.asx-tab{flex:1;min-width:0;padding:8px 6px;border-radius:10px;border:1px solid #2a3766;background:#131d40;color:#cbd5ff;font-size:13px;cursor:pointer}' +
    '.asx-tab.on{background:linear-gradient(135deg,#6d28d9,#4c1d95);border-color:#a78bfa;color:#fff}' +
    '.asx-card,.asx-row{background:#131d40;border:1px solid #2a3766;border-radius:12px;padding:10px;display:flex;gap:10px;align-items:center;flex-wrap:wrap}' +
    '.asx-col{display:flex;flex-direction:column;gap:8px}' +
    '.asx-grow{flex:1;min-width:0}' +
    '.asx-muted{color:#94a3b8;font-size:12px;overflow-wrap:anywhere}' +
    '.asx-note{background:#2a1f05;border:1px solid #f5c542;color:#fde68a;border-radius:10px;padding:8px;font-size:13px}' +
    '.asx-avatar{width:44px;height:44px;border-radius:50%;background:#2e1065;border:2px solid #f5c542;display:flex;align-items:center;justify-content:center;color:#f5c542;font-weight:700;overflow:hidden;flex:none}' +
    '.asx-avatar img{width:100%;height:100%;object-fit:cover}' +
    '.asx-btn{padding:9px 12px;border-radius:10px;border:1px solid #6d28d9;background:#1e1b4b;color:#fff;cursor:pointer;font-size:14px}' +
    '.asx-btn.gold{background:#f5c542;color:#1e1b4b;border-color:#f5c542;font-weight:700}' +
    '.asx-btn.danger{border-color:#f87171;color:#fecaca}' +
    '.asx-btn:disabled{opacity:.5}' +
    '.asx-actions{display:flex;gap:6px;flex-wrap:wrap}' +
    '.asx-input{width:100%;box-sizing:border-box;padding:9px;border-radius:10px;border:1px solid #2a3766;background:#0b1229;color:#fff;font-size:15px}' +
    '.asx-inline{display:flex;gap:6px;align-items:center;flex-wrap:wrap}' +
    '.asx-check{display:flex;gap:8px;align-items:center;font-size:14px}' +
    '.asx-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;text-align:center;width:100%}' +
    '.asx-stats b{display:block;color:#f5c542;font-size:18px}' +
    '.asx-chatlist{max-height:50vh;overflow:auto;display:flex;flex-direction:column;gap:8px;padding:2px}' +
    '.asx-bub{max-width:80%;gap:4px}' +
    '.asx-bub.me{align-self:flex-end;border-color:#7c3aed}' +
    '.asx-bub.them{align-self:flex-start}';

  var ui = { root: null, tab: 'profile', me: null, stats: {}, friends: [], requests: [], blocked: [], notes: [], banner: '', chView: 'list', chList: [], badges: [], quiz: null, result: null, groups: [], grView: 'list', group: null, grMsgs: [], grSearch: [], wars: [], warView: null };

  /* ---------- small helpers ---------- */
  function lang() { return (document.documentElement.lang || 'ar').slice(0, 2) === 'en' ? 1 : 0; }
  function t(k) { return (S[k] || [k, k])[lang()]; }
  function cfg() { return window.APEX_SOCIAL_CONFIG || {}; }
  function safeSupabaseUrl(v) {
    try {
      var u = new URL(String(v || ''));
      return u.protocol === 'https:' && !u.username && !u.password && !u.search && !u.hash && (u.pathname === '/' || u.pathname === '') ? u.origin : '';
    } catch (e) { return ''; }
  }
  function enabled() { return !!(safeSupabaseUrl(cfg().url) && cfg().anonKey); }
  // Fariss is final authority: explicit UI clicks pass approved:true; programmatic sensitive
  // actions must confirm. This never grants server permission—RLS/RPC checks remain authoritative.
  function requireSocialApproval(action, opts) {
    opts = opts || {};
    if (opts.approved === true) return true;
    var ask = typeof opts.confirm === 'function' ? opts.confirm : (typeof confirm === 'function' ? confirm : null);
    if (!ask || !ask(opts.message || ('تأكيد إجراء حساس: ' + action + '؟'))) throw new Error('approval_required');
    return true;
  }
  function session() { try { return JSON.parse(localStorage.getItem(LS.session) || 'null'); } catch (e) { return null; } }
  function saveSession(s) { if (s) localStorage.setItem(LS.session, JSON.stringify(s)); else localStorage.removeItem(LS.session); }
  function netErr(e) { return !!(e && (e.offline || e instanceof TypeError || e.name === 'TypeError')); }
  function errText(e) {
    if (netErr(e)) return ERR.offline[lang()];
    var m = e && e.message;
    if (m && ERR[m]) return ERR[m][lang()];
    // Never echo raw server text: PostgREST/SQL messages can leak schema detail.
    // Map by status to a friendly, safe message instead.
    var st = e && e.status;
    if (st === 401) return ERR.session_expired[lang()];
    if (st === 403) return ERR.forbidden[lang()];
    if (st === 404) return ERR.not_found[lang()];
    if (st === 429) return ERR.rate_limited[lang()];
    if (st >= 500) return ERR.server_error[lang()];
    return t('generic');
  }
  function newCid() { return Date.now().toString(36) + '-' + randHex(6); }
  function validateMsg(text) {
    var body = String(text == null ? '' : text).trim();
    if (!body) throw new Error('msg_empty');
    if (body.length > MAX_MSG) throw new Error('msg_too_long');
    return body;
  }
  function validateAvatarMeta(file) {
    if (!file || !/^image\/(jpeg|png|webp)$/.test(file.type || '')) throw new Error('avatar_type');
    if (file.size > MAX_AVATAR_IN) throw new Error('avatar_too_large');
  }
  /* Mute is client-side (the server has no mute RPC yet): muted senders' messages are
   * collapsed on this device and their notifications do not count toward the badge. */
  function mutedMap() { try { return JSON.parse(localStorage.getItem(LS.muted) || '{}'); } catch (e) { return {}; } }
  function mutedSet() { var m = mutedMap(); var u = uid(); return new Set(u && Array.isArray(m[u]) ? m[u] : []); }
  function isMuted(id) { return !!id && mutedSet().has(id); }
  function toggleMute(id) {
    var u = uid(); if (!u || !id) return;
    var m = mutedMap(); var set = new Set(Array.isArray(m[u]) ? m[u] : []);
    if (set.has(id)) set.delete(id); else set.add(id);
    m[u] = Array.from(set); localStorage.setItem(LS.muted, JSON.stringify(m));
  }
  function uid() {
    var s = session(); if (!s || !s.access_token) return null;
    try { return JSON.parse(atob(s.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub; } catch (e) { return null; }
  }
  function safeSocialUrl(value, attr) {
    var v = String(value == null ? '' : value).trim();
    if (!v || /[\u0000-\u0020\u007f"'<>`\\]/.test(v) || v.indexOf('//') === 0) return '';
    if (/^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(v)) return (attr === 'src' || attr === 'poster') ? v : '';
    if (attr === 'href' && /^(mailto:|tel:|#)/i.test(v)) return v;
    try {
      var u = new URL(v);
      if (u.protocol !== 'https:' || u.username || u.password) return '';
      return u.href;
    } catch (e) { return ''; }
  }
  function safeSocialSrcset(value) {
    var parts = String(value || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    if (!parts.length || parts.length > 8) return '';
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var bits = parts[i].split(/\s+/);
      var url = safeSocialUrl(bits[0], 'src');
      if (!url || bits.length > 2 || (bits[1] && !/^(\d+w|\d+(\.\d+)?x)$/.test(bits[1]))) return '';
      out.push(url + (bits[1] ? ' ' + bits[1] : ''));
    }
    return out.join(', ');
  }
  function el(tag, props, kids) {
    var n = document.createElement(tag);
    if (props) Object.keys(props).forEach(function (k) {
      var v = props[k]; var lk = String(k).toLowerCase();
      if (/^on/.test(lk) || lk === 'srcdoc' || lk === 'style' || lk === 'innerhtml' || lk === 'outerhtml') return;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k === 'value') n.value = v;
      else if (k === 'on') Object.keys(v || {}).forEach(function (ev) { if (typeof v[ev] === 'function') n.addEventListener(ev, v[ev]); });
      else if (lk === 'href' || lk === 'src' || lk === 'poster' || lk === 'cite' || lk === 'action' || lk === 'formaction') {
        var safe = safeSocialUrl(v, lk === 'action' || lk === 'formaction' || lk === 'cite' ? 'href' : lk);
        if (safe) n.setAttribute(lk, safe);
      } else if (lk === 'srcset') {
        var ss = safeSocialSrcset(v); if (ss) n.setAttribute('srcset', ss);
      } else if (v !== false && v != null) n.setAttribute(k, v === true ? '' : String(v));
    });
    (kids || []).forEach(function (c) { if (c != null) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  function btn(label, fn, cls) {
    var b = el('button', { class: 'asx-btn' + (cls ? ' ' + cls : ''), text: label });
    b.addEventListener('click', function () {
      if (b.disabled) return; // duplicate-operation guard: one run at a time
      b.disabled = true; // synchronous lock: double-tap cannot start a second publish/delete/send
      var r; try { r = fn(); } catch (e) { b.disabled = false; return; }
      if (r && typeof r.then === 'function') r.then(function () { b.disabled = false; }, function () { b.disabled = false; });
      else setTimeout(function () { b.disabled = false; }, 750);
    });
    return b;
  }
  function stat(label, val) { return el('div', null, [el('b', { text: String(val) }), el('span', { class: 'asx-muted', text: label })]); }
  function labeled(label, node) { return el('label', { class: 'asx-col' }, [el('span', { class: 'asx-muted', text: label }), node]); }
  function avatarEl(url, name) {
    var a = el('div', { class: 'asx-avatar' });
    var safeUrl = safeSocialUrl(url, 'src'); // https or raster data only; no credentials/svg/javascript/http
    if (safeUrl) a.appendChild(el('img', { src: safeUrl, alt: '', referrerpolicy: 'no-referrer', loading: 'lazy' }));
    else a.textContent = (name || '?').trim().charAt(0).toUpperCase();
    return a;
  }
  function presence(p) {
    if (p.is_online) return t('onlineNow');
    if (p.last_seen_at) return t('lastSeen') + ': ' + new Date(p.last_seen_at).toLocaleString(lang() ? 'en-GB' : 'ar');
    return '';
  }
  function personRow(p, actions) {
    var pr = presence(p);
    return el('div', { class: 'asx-row' }, [
      avatarEl(p.avatar_url, p.display_name),
      el('div', { class: 'asx-grow' }, [
        el('strong', { text: p.display_name || '—' }),
        el('div', { class: 'asx-muted', dir: 'ltr', text: '@' + (p.username || '') + ' · ' + (p.apex_id || '') }),
        pr ? el('div', { class: 'asx-muted', text: pr }) : null
      ]),
      el('div', { class: 'asx-actions' }, actions)
    ]);
  }
  function copyText(s) {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(s).then(function () { ui.banner = t('copied'); render(); }, function () {});
  }

  /* ---------- HTTP (Supabase Auth + PostgREST + Storage) ---------- */
  function http(path, o) {
    o = o || {};
    if (navigator.onLine === false) { var off = new Error('offline'); off.offline = true; return Promise.reject(off); }
    var headers = { apikey: cfg().anonKey };
    var tok = o.noAuth ? null : (session() || {}).access_token;
    if (tok) headers.Authorization = 'Bearer ' + tok;
    var body;
    if (o.raw !== undefined) { Object.assign(headers, o.headers || {}); body = o.raw; }
    else if (o.body !== undefined) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(o.body); }
    return fetch(cfg().url + path, { method: o.method || 'GET', headers: headers, body: body }).then(function (r) {
      return r.text().then(function (txt) {
        var j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) { j = null; }
        if (!r.ok) {
          var code = j && (j.message || j.msg || j.error_description || j.error);
          var err = new Error(ERR[code] ? code : ('http_' + r.status));
          err.status = r.status;
          var ra = parseInt(r.headers.get('retry-after'), 10);
          if (!isNaN(ra)) err.retryAfter = ra;
          throw err;
        }
        return j;
      });
    }).catch(function (e) {
      var retry = function (delay) {
        return new Promise(function (res) { setTimeout(res, delay); }).then(function () {
          var o2 = {}; Object.keys(o).forEach(function (k) { o2[k] = o[k]; }); o2._retried = true; return http(path, o2);
        });
      };
      if (o._retried) throw e; // every automatic retry happens at most once
      // Session expired mid-flight: refresh once and retry the request once.
      if (e && e.status === 401 && !o.noAuth && session()) {
        return fresh(true).then(function () { var o2 = {}; Object.keys(o).forEach(function (k) { o2[k] = o[k]; }); o2._retried = true; return http(path, o2); });
      }
      // Throttled: the server told us to wait, so one delayed retry is safe for any method.
      if (e && e.status === 429) return retry(Math.min(5000, Math.max(250, (e.retryAfter || 1) * 1000)));
      // 403 = RLS/permission deny: retrying cannot help; surface it as 'forbidden'.
      if (e && e.status === 403) throw e;
      // Transient gateway/network failure: retry once with backoff, idempotent requests only,
      // so a mutation is never silently sent twice (mutations go through the offline queue).
      var transient = e && (e.status === 502 || e.status === 503 || e.status === 504 || netErr(e));
      if (transient && (o.idempotent || (o.method || 'GET') === 'GET')) return retry(400);
      throw e;
    });
  }
  function store(j) {
    var s = {
      access_token: j.access_token,
      refresh_token: j.refresh_token,
      expires_at: j.expires_at || Math.floor(Date.now() / 1000) + (j.expires_in || 3600)
    };
    saveSession(s);
    return s;
  }
  var refreshing = null;
  function fresh(force) {
    var s = session();
    if (!s) return Promise.resolve(null);
    if (!force && s.expires_at * 1000 - Date.now() > 60000) return Promise.resolve(s);
    if (refreshing) return refreshing; // concurrent callers share one refresh
    refreshing = http('/auth/v1/token?grant_type=refresh_token', { method: 'POST', noAuth: true, body: { refresh_token: s.refresh_token } })
      .then(store)
      .catch(function (e) { if (e.status === 400 || e.status === 401) { saveSession(null); throw new Error('session_expired'); } throw e; })
      .then(function (v) { refreshing = null; return v; }, function (e) { refreshing = null; throw e; });
    return refreshing;
  }
  var READ_RPC = /^(list_|get_|search_|my_tribe$|tribe_ranking$|team_goal_progress$)/;
  function rpc(fn, body) {
    return fresh().then(function (s) {
      if (!s) throw new Error('not_authenticated');
      return http('/rest/v1/rpc/' + fn, { method: 'POST', body: body || {}, idempotent: READ_RPC.test(fn) });
    });
  }

  /* ---------- Google sign-in (OAuth 2.0 PKCE through Supabase) ---------- */
  function randHex(bytes) {
    var a = crypto.getRandomValues(new Uint8Array(bytes));
    return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }
  function b64url(buf) {
    var a = new Uint8Array(buf), s = '';
    for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function signIn() {
    if (navigator.onLine === false) { var off = new Error('offline'); off.offline = true; return Promise.reject(off); }
    var v = randHex(48);
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)).then(function (d) {
      localStorage.setItem(LS.verifier, v);
      var back = location.origin + location.pathname;
      var base = safeSupabaseUrl(cfg().url); if (!base) throw new Error('social_not_configured');
      location.href = base + '/auth/v1/authorize?provider=google&redirect_to=' + encodeURIComponent(back) +
        '&code_challenge=' + b64url(d) + '&code_challenge_method=s256';
    });
  }
  // Runs on load: if we just came back from Google with ?code=, exchange it for a session.
  function handleReturn() {
    var code = new URLSearchParams(location.search).get('code');
    var v = localStorage.getItem(LS.verifier);
    if (!code || !v || !enabled()) return Promise.resolve(false);
    localStorage.removeItem(LS.verifier);
    history.replaceState(null, '', location.pathname + location.hash);
    return http('/auth/v1/token?grant_type=pkce', { method: 'POST', noAuth: true, body: { auth_code: code, code_verifier: v } })
      .then(function (j) { store(j); return true; })
      .catch(function () { return false; });
  }
  function signOut() {
    var p = session() ? http('/auth/v1/logout', { method: 'POST' }).catch(function () {}) : Promise.resolve();
    return p.then(function () { saveSession(null); clearUiState(); });
  }

  /* ---------- Offline queue v2: per-user, client ids, dedupe, ordered, crash-safe ---------- */
  function stableKey(fn, body) {
    var keys = Object.keys(body || {}).sort();
    return fn + '|' + keys.map(function (k) { return k + '=' + JSON.stringify(body[k]); }).join('&');
  }
  function dedupeKey(item) { return MSG_FNS[item.fn] ? ('cid|' + item.cid) : stableKey(item.fn, item.body); }
  function readQueue() {
    var q; try { q = JSON.parse(localStorage.getItem(LS.queue) || '[]'); } catch (e) { q = []; }
    if (!Array.isArray(q)) q = [];
    // Migrate pre-v2 items ({fn, body} only): the session persists across the app update on the
    // same device, so the current session is the user who queued them.
    var u = uid(); var dirty = false;
    q = q.map(function (it) {
      if (!it || !QUEUED[it.fn]) { dirty = true; return null; } // tampered/legacy queue can never replay delete/admin RPCs
      var body = it.body && typeof it.body === 'object' ? Object.assign({}, it.body) : {};
      if (MSG_FNS[it.fn]) {
        try { body.p_body = validateMsg(body.p_body); } catch (e) { dirty = true; return null; }
      }
      if (it.cid) { if (body.p_body !== (it.body || {}).p_body) dirty = true; return Object.assign({}, it, { body: body }); }
      dirty = true;
      return { cid: newCid(), uid: u, fn: it.fn, body: body, ts: Date.now(), tries: 0 };
    }).filter(Boolean);
    if (dirty) writeQueue(q);
    return q;
  }
  function writeQueue(q) { localStorage.setItem(LS.queue, JSON.stringify(q.slice(-QUEUE_MAX))); }
  function enqueue(fn, body, cid) {
    if (!QUEUED[fn]) throw new Error('queue_not_allowed');
    body = Object.assign({}, body || {});
    if (MSG_FNS[fn]) body.p_body = validateMsg(body.p_body);
    var q = readQueue();
    var item = { cid: cid || newCid(), uid: uid(), fn: fn, body: body || {}, ts: Date.now(), tries: 0 };
    var key = dedupeKey(item);
    // Same action queued twice (double-tap offline, retry after a crash): keep exactly one copy.
    if (q.some(function (x) { return x.uid === item.uid && dedupeKey(x) === key; })) return item;
    if (q.length >= QUEUE_MAX) throw new Error('queue_full');
    q.push(item); writeQueue(q);
    return item;
  }
  var flushing = false; var flushTimer = null;
  function scheduleFlush(delayMs) {
    if (flushTimer) return;
    flushTimer = setTimeout(function () { flushTimer = null; flush().then(function () { if (ui.root && !ui.root.hidden && session()) return loadAll().catch(function () {}).then(render); }); }, delayMs);
  }
  function flush() {
    if (flushing) return Promise.resolve(0); // never send the same queued action twice
    var me = uid();
    if (!me || navigator.onLine === false || !session()) return Promise.resolve(0);
    flushing = true;
    var done = 0;
    var step = function () {
      var q = readQueue();
      // Cross-user isolation: only ever send items queued by the currently signed-in user.
      // Another account's items stay stored untouched until that account signs in again.
      var idx = q.findIndex(function (x) { return x.uid === me; });
      if (idx === -1) { flushing = false; return Promise.resolve(done); }
      var item = q[idx];
      return rpc(item.fn, item.body).then(function () {
        done++;
        writeQueue(readQueue().filter(function (x) { return x.cid !== item.cid; })); // persist before the next send: a crash mid-flush cannot resend this one
        if (ui.pendingMsgs) delete ui.pendingMsgs[item.cid];
        return step();
      }, function (e) {
        var st = e && e.status;
        // Unknown errors (no HTTP status) are treated as transient too: never drop a queued
        // action on an error we cannot classify.
        if (netErr(e) || st === 429 || !st || (e && e.message === 'session_expired')) {
          // Transient: keep this item and everything after it (order preserved), try later.
          var q2 = readQueue().map(function (x) { if (x.cid === item.cid) x.tries = (x.tries || 0) + 1; return x; });
          writeQueue(q2); flushing = false;
          scheduleFlush(st === 429 ? Math.min(30000, Math.max(1000, (e.retryAfter || 2) * 1000)) : 5000);
          return done;
        }
        // Definitive server rejection (4xx: already friends, blocked, invalid...): drop it;
        // the refreshed lists show the real state.
        writeQueue(readQueue().filter(function (x) { return x.cid !== item.cid; }));
        if (ui.pendingMsgs) delete ui.pendingMsgs[item.cid];
        return step();
      });
    };
    return step().then(function (d) { flushing = false; return d; }, function (e) { flushing = false; throw e; });
  }
  function act(fn, body) {
    if (!QUEUED[fn]) return Promise.reject(new Error('queue_not_allowed'));
    if (MSG_FNS[fn]) { try { body = Object.assign({}, body || {}, { p_body: validateMsg((body || {}).p_body) }); } catch (e) { return Promise.reject(e); } }
    if (navigator.onLine === false) {
      enqueue(fn, body);
      return Promise.resolve({ queued: true });
    }
    return rpc(fn, body).catch(function (e) {
      if (netErr(e)) { enqueue(fn, body); return { queued: true }; }
      throw e;
    });
  }
  // Chat send with a client id: queued offline, shown as pending, never duplicated on retry.
  function sendMsg(fn, body, ctx) {
    if (!MSG_FNS[fn]) return Promise.reject(new Error('queue_not_allowed'));
    try { body = Object.assign({}, body || {}, { p_body: validateMsg((body || {}).p_body) }); } catch (e) { return Promise.reject(e); }
    var cid = newCid();
    if (!ui.pendingMsgs) ui.pendingMsgs = {};
    ui.pendingMsgs[cid] = { cid: cid, fn: fn, body: body, ctx: ctx || '', queued: navigator.onLine === false, ts: Date.now() };
    if (navigator.onLine === false) { enqueue(fn, body, cid); return Promise.resolve({ queued: true, cid: cid }); }
    return rpc(fn, body).then(function (r) {
      delete ui.pendingMsgs[cid];
      return r;
    }, function (e) {
      if (netErr(e)) { enqueue(fn, body, cid); ui.pendingMsgs[cid].queued = true; return { queued: true, cid: cid }; }
      delete ui.pendingMsgs[cid];
      throw e;
    });
  }
  function pendingFor(ctx) {
    if (!ui.pendingMsgs) return [];
    return Object.keys(ui.pendingMsgs).map(function (k) { return ui.pendingMsgs[k]; })
      .filter(function (p) { return p.ctx === ctx; })
      .sort(function (a, b) { return a.ts - b.ts; });
  }

  /* ---------- Data loading + mutations ---------- */
  function loadAll() {
    var uid0 = uid(); // if the account changes mid-load, discard the old account's data
    return Promise.all([
      rpc('get_my_profile'), rpc('get_my_stats'), rpc('list_friends'),
      rpc('list_requests'), rpc('list_blocked'), rpc('list_notifications', { p_limit: 30 }),
      rpc('list_my_challenges'), rpc('list_my_badges')
    ]).then(function (r) {
      if (uid() !== uid0) return;
      ui.me = r[0]; ui.stats = r[1] || {}; ui.friends = r[2] || [];
      ui.requests = r[3] || []; ui.blocked = r[4] || []; ui.notes = r[5] || [];
      ui.chList = r[6] || []; ui.badges = r[7] || [];
    }).then(function () { return loadTribe().catch(function () {}); })
      .then(function () { return loadConvs().catch(function () {}); })
      .then(function () { return loadGroups().catch(function () {}); })
      .then(function () { return loadWars().catch(function () {}); })
      .then(function () { return loadAdmin(); });
  }
  /* ---------- Moderator tab: the server checks _is_admin(); others get 'not_allowed' ---------- */
  function loadAdmin() {
    if (!ui.me) return Promise.resolve();
    return rpc('list_open_reports').then(function (rows) {
      ui.isAdmin = true; ui.reports = rows || [];
    }, function (e) {
      if (netErr(e)) return; // keep the last known state while offline
      ui.isAdmin = false; ui.reports = [];
    });
  }
  function adminAct(kind, id, action, opts) {
    try { requireSocialApproval('resolve_report:' + action, opts); } catch (e) { return Promise.resolve(false); }
    return rpc('resolve_report', { p_kind: kind, p_id: id, p_action: action })
      .then(function () { return loadAdmin(); })
      .then(function () { ui.banner = t('adminDone'); render(); })
      .catch(function (e) { ui.banner = errText(e); render(); });
  }
  function adminTab() {
    var rows = ui.reports || [];
    var head = el('div', { class: 'asx-card', text: t('adminTitle') + ' (' + rows.length + ')' });
    if (!rows.length) return el('div', { class: 'asx-col' }, [head, el('div', { class: 'asx-muted', text: t('adminEmpty') })]);
    return el('div', { class: 'asx-col' }, [head].concat(rows.map(function (r) {
      var isMsg = r.kind === 'message';
      var btns = [];
      if (isMsg) btns.push(btn(t('adminHide'), function () { return adminAct('message', r.report_id, 'hide'); }));
      btns.push(btn(t('adminDismiss'), function () { return adminAct(r.kind, r.report_id, 'dismiss'); }));
      var when = r.created_at ? String(r.created_at).slice(0, 16).replace('T', ' ') : '';
      var kids = [
        el('div', { class: 'asx-muted', text: (isMsg ? t('adminMsg') : t('adminUser')) + (when ? ' · ' + when : '') }),
        isMsg ? el('div', { text: r.message_body || '' }) : null,
        el('div', { class: 'asx-muted', text: t('adminBy') + ': ' + (r.reporter_name || '—') + ' · ' + t('adminOn') + ': ' + (r.reported_name || '—') }),
        el('div', { class: 'asx-muted', text: t('adminReason') + ': ' + (r.reason || '—') }),
        el('div', { class: 'asx-row' }, btns)
      ].filter(Boolean);
      return el('div', { class: 'asx-card asx-col' }, kids);
    })));
  }
  function saveProfile(patch) {
    var m = ui.me || {};
    var p = Object.assign({
      p_display_name: m.display_name, p_username: m.username, p_specialty: m.specialty,
      p_university: m.university, p_batch_year: m.batch_year, p_avatar_url: m.avatar_url,
      p_status_visible: m.status_visible, p_last_seen_visible: m.last_seen_visible
    }, patch);
    return rpc('update_profile', p).then(function (r) { ui.me = r; });
  }
  // Runs a promise, sets the banner, reloads the data and redraws.
  function run(promise, okKey) {
    return Promise.resolve(promise).then(function (r) {
      if (r && r.queued) ui.banner = t('queued');
      else if (okKey) ui.banner = t(okKey);
      return loadAll().catch(function () {});
    }).catch(function (e) {
      ui.banner = errText(e);
    }).then(render);
  }
  function resize(file, max) {
    return new Promise(function (res, rej) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        if (img.width > 8000 || img.height > 8000) { URL.revokeObjectURL(url); return rej(new Error('avatar_dims')); }
        var k = Math.min(1, max / Math.max(img.width, img.height));
        var c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { if (b) res(b); else rej(new Error('invalid_avatar')); }, 'image/jpeg', 0.85);
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('invalid_avatar')); };
      img.src = url;
    });
  }
  function avatarChange(file) {
    try { validateAvatarMeta(file); } catch (e) { ui.banner = errText(e); return render(); }
    var blob;
    return run(resize(file, 256).then(function (b) {
      if (b.size > 250 * 1024) throw new Error('avatar_too_large');
      blob = b;
      return fresh();
    }).then(function (s) {
      var id = uid();
      if (!s || !id) throw new Error('not_authenticated');
      // A new unique file name each time: only the INSERT policy is needed (no upsert), and old photos
      // do not collide. The folder is still the user's id, which the policy checks.
      var path = id + '/avatar-' + Date.now() + '.jpg';
      return http('/storage/v1/object/' + BUCKET + '/' + path, {
        method: 'POST', raw: blob, headers: { 'Content-Type': 'image/jpeg' }
      }).then(function () {
        return saveProfile({ p_avatar_url: safeSupabaseUrl(cfg().url) + '/storage/v1/object/public/' + BUCKET + '/' + path });
      });
    }), 'saved');
  }
  function clearUiState() {
    stopChatTimer(); stopGroupTimer(); stopTimer();
    ui.me = null; ui.stats = {}; ui.friends = []; ui.requests = []; ui.blocked = []; ui.notes = [];
    ui.chList = []; ui.badges = []; ui.groups = []; ui.convs = []; ui.tribe = null; ui.chat = null;
    ui.group = null; ui.grMsgs = []; ui.reports = []; ui.isAdmin = false; ui.pendingMsgs = {};
  }
  function deleteAccount(confirmText) {
    if (confirmText !== 'DELETE') return Promise.reject(new Error('approval_required'));
    var me = uid();
    return rpc('delete_my_account', { p_confirm: confirmText }).then(function () {
      // Purge everything local that belongs to the deleted account.
      writeQueue(readQueue().filter(function (x) { return x.uid !== me; }));
      var m = mutedMap(); delete m[me]; localStorage.setItem(LS.muted, JSON.stringify(m));
      localStorage.removeItem(LS.verifier);
      saveSession(null); clearUiState();
    });
  }

  /* ---------- Views ---------- */
  function tabsBar() {
    var pending = ui.requests.filter(function (r) { return r.direction === 'incoming'; }).length +
                  ui.notes.filter(function (n) { return !n.read_at && !isMuted(n.actor_id || n.from_id || n.user_id); }).length;
    var defs = [
      ['profile', t('tabProfile')], ['friends', t('tabFriends')],
      ['requests', t('tabRequests') + (pending ? ' (' + pending + ')' : '')],
      ['search', t('tabSearch')], ['challenges', t('tabChallenges')], ['tribe', t('tabTribe')], ['chat', t('tabChat')], ['groups', t('tabGroups')], ['settings', t('tabSettings')]
    ].concat(ui.isAdmin ? [['admin', t('tabAdmin')]] : []);
    return el('div', { class: 'asx-tabs' }, defs.map(function (d) {
      return el('button', {
        class: 'asx-tab' + (ui.tab === d[0] ? ' on' : ''), text: d[1],
        on: { click: function () { ui.tab = d[0]; ui.banner = ''; render(); } }
      });
    }));
  }
  function signedOut() {
    return el('div', { class: 'asx-card asx-col' }, [
      el('p', { text: t('guest') }),
      btn(t('login'), function () { signIn().catch(function (e) { ui.banner = errText(e); render(); }); }, 'gold')
    ]);
  }
  function profileTab() {
    var m = ui.me || {}, st = ui.stats || {};
    var fName = el('input', { class: 'asx-input', value: m.display_name || '', maxlength: 40 });
    var fUser = el('input', { class: 'asx-input', dir: 'ltr', value: m.username || '', maxlength: 20 });
    var fSpec = el('input', { class: 'asx-input', value: m.specialty || '', maxlength: 60 });
    var fUni = el('input', { class: 'asx-input', value: m.university || '', maxlength: 80 });
    var fBatch = el('input', { class: 'asx-input', type: 'number', min: 1950, max: 2100, value: m.batch_year || '' });
    var file = el('input', { type: 'file', accept: 'image/*', hidden: true, on: { change: function (e) {
      var f = e.target.files && e.target.files[0]; if (f) avatarChange(f);
    } } });
    return el('div', { class: 'asx-col' }, [
      el('div', { class: 'asx-card' }, [
        avatarEl(m.avatar_url, m.display_name),
        btn(t('photo'), function () { file.click(); }), file
      ]),
      labeled(t('name'), fName),
      labeled(t('username'), fUser),
      labeled(t('apexId'), el('div', { class: 'asx-inline' }, [
        el('code', { dir: 'ltr', text: m.apex_id || '—' }),
        btn(t('copy'), function () { copyText(m.apex_id || ''); })
      ])),
      labeled(t('specialty'), fSpec),
      labeled(t('university'), fUni),
      labeled(t('batch'), fBatch),
      btn(t('save'), function () {
        return run(saveProfile({
          p_display_name: fName.value, p_username: fUser.value, p_specialty: fSpec.value,
          p_university: fUni.value, p_batch_year: fBatch.value ? parseInt(fBatch.value, 10) : null
        }), 'saved');
      }, 'gold'),
      el('div', { class: 'asx-card' }, [el('div', { class: 'asx-stats' }, [
        stat(t('friends'), st.friends || 0), stat(t('points'), m.points || 0),
        stat(t('wins'), m.wins || 0), stat(t('level'), st.level || 1)
      ])]),
      el('p', { class: 'asx-muted', text: t('guestNote') })
    ]);
  }
  function friendsTab() {
    var m = ui.me || {};
    var head = el('div', { class: 'asx-inline' }, [
      btn(t('invite'), function () { copyText(t('inviteTxt') + (m.apex_id || '')); })
    ]);
    if (!ui.friends.length) return el('div', { class: 'asx-col' }, [head, el('p', { class: 'asx-muted', text: t('noFriends') })]);
    return el('div', { class: 'asx-col' }, [head].concat(ui.friends.map(function (p) {
      return personRow(p, [
        btn(t('remove'), function () {
          if (confirm(t('remove') + ' @' + (p.username || '') + '?')) return run(act('remove_friend', { p_user: p.user_id }), 'saved');
        }),
        btn(t('block'), function () {
          if (confirm(t('block') + ' @' + (p.username || '') + '?')) return run(act('block_user', { p_user: p.user_id }), 'saved');
        }, 'danger'),
        btn(isMuted(p.user_id) ? t('unmute') : t('mute'), function () { toggleMute(p.user_id); render(); }),
        btn(t('report'), function () {
          var r = prompt(t('reason'));
          if (r && r.trim().length >= 5) return run(rpc('report_user', { p_user: p.user_id, p_reason: r.trim() }), 'reported');
        })
      ]);
    })));
  }
  function requestsTab() {
    var wrap = el('div', { class: 'asx-col' });
    wrap.appendChild(el('strong', { text: t('notifs') }));
    if (!ui.notes.length) wrap.appendChild(el('p', { class: 'asx-muted', text: t('noNotifs') }));
    ui.notes.slice(0, 15).forEach(function (n) {
      var who = n.actor_name || n.actor_username || '';
      wrap.appendChild(el('div', { class: 'asx-row' }, [
        el('div', { class: 'asx-grow', text: who + ' ' + (n.kind === 'friend_request' ? t('nReq') : t('nAcc')) }),
        n.read_at ? null : el('span', { class: 'asx-muted', text: '•' })
      ]));
    });
    if (ui.notes.some(function (n) { return !n.read_at; })) {
      wrap.appendChild(btn(t('markRead'), function () { return run(rpc('mark_notifications_read'), null); }));
    }
    var inc = ui.requests.filter(function (r) { return r.direction === 'incoming'; });
    var out = ui.requests.filter(function (r) { return r.direction === 'outgoing'; });
    wrap.appendChild(el('strong', { text: t('incoming') }));
    if (!inc.length) wrap.appendChild(el('p', { class: 'asx-muted', text: t('noReq') }));
    inc.forEach(function (r) {
      wrap.appendChild(personRow(r, [
        btn(t('accept'), function () { return run(act('respond_request', { p_friendship: r.friendship_id, p_accept: true }), 'saved'); }, 'gold'),
        btn(t('reject'), function () { return run(act('respond_request', { p_friendship: r.friendship_id, p_accept: false }), 'saved'); }, 'danger')
      ]));
    });
    wrap.appendChild(el('strong', { text: t('outgoing') }));
    if (!out.length) wrap.appendChild(el('p', { class: 'asx-muted', text: t('noReq') }));
    out.forEach(function (r) {
      wrap.appendChild(personRow(r, [
        btn(t('cancel'), function () { return run(act('cancel_request', { p_friendship: r.friendship_id }), 'saved'); })
      ]));
    });
    return wrap;
  }
  function searchTab() {
    var input = el('input', { class: 'asx-input', placeholder: t('searchPh'), maxlength: 40 });
    var list = el('div', { class: 'asx-col' });
    function go() {
      var v = input.value.trim();
      if (v.length < 3) { ui.banner = ERR.query_too_short[lang()]; return render(); }
      list.textContent = '';
      rpc('search_users', { p_query: v }).then(function (rows) {
        if (!rows.length) list.appendChild(el('p', { class: 'asx-muted', text: t('noResults') }));
        rows.forEach(function (p) {
          list.appendChild(personRow(p, [btn(t('add'), function () { return run(act('send_friend_request', { p_user: p.user_id }), 'sent'); }, 'gold')]));
        });
      }).catch(function (e) { ui.banner = errText(e); render(); });
    }
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    return el('div', { class: 'asx-col' }, [
      el('div', { class: 'asx-inline' }, [input, btn(t('search'), go)]),
      el('p', { class: 'asx-muted', dir: 'ltr', text: 'APEX ID: ' + ((ui.me && ui.me.apex_id) || '—') }),
      list
    ]);
  }
  function settingsTab() {
    var m = ui.me || {};
    var chkOn = el('input', { type: 'checkbox', checked: !!m.status_visible });
    var chkSeen = el('input', { type: 'checkbox', checked: !!m.last_seen_visible });
    var savePriv = function () { return run(saveProfile({ p_status_visible: chkOn.checked, p_last_seen_visible: chkSeen.checked }), 'saved'); };
    chkOn.addEventListener('change', savePriv);
    chkSeen.addEventListener('change', savePriv);
    var delInput = el('input', { class: 'asx-input', dir: 'ltr', placeholder: 'DELETE' });
    var blockedList = ui.blocked.length
      ? ui.blocked.map(function (b) {
          return personRow(b, [btn(t('unblock'), function () { return run(rpc('unblock_user', { p_user: b.user_id }), 'saved'); })]);
        })
      : [el('p', { class: 'asx-muted', text: t('noBlocked') })];
    var mutedIds = Array.from(mutedSet());
    var mutedRows = mutedIds.length
      ? mutedIds.map(function (id) {
          var f = (ui.friends || []).find(function (x) { return x.user_id === id; });
          return personRow(f || { display_name: id.slice(0, 8) + '…', username: '', apex_id: '' }, [btn(t('unmute'), function () { toggleMute(id); render(); })]);
        })
      : [el('p', { class: 'asx-muted', text: t('noMuted') })];
    return el('div', { class: 'asx-col' }, [
      el('strong', { text: t('privacy') }),
      el('label', { class: 'asx-check' }, [chkOn, t('showOnline')]),
      el('label', { class: 'asx-check' }, [chkSeen, t('showSeen')]),
      el('strong', { text: t('blockedTitle') }),
      el('div', { class: 'asx-col' }, blockedList),
      el('strong', { text: t('mutedTitle') }),
      el('div', { class: 'asx-col' }, mutedRows),
      el('strong', { text: t('delTitle') }),
      el('p', { class: 'asx-muted', text: t('delWarn') }),
      delInput,
      btn(t('delBtn'), function () {
        return deleteAccount(delInput.value.trim()).then(function () { ui.banner = t('done'); render(); }, function (e) { ui.banner = errText(e); render(); });
      }, 'danger'),
      btn(t('logout'), function () { return signOut().then(function () { ui.me = null; ui.banner = ''; render(); }); })
    ]);
  }

  /* ---------- Challenges (phase 2) ---------- */
  var timer = null;
  var KIND = { daily: 'kDaily', subject: 'kSubject', weekly: 'kWeekly', duel: 'kDuel', team_goal: 'kTeam', review: 'kReview' };
  var MODE_KEY = { classic: 'modeClassic', speed: 'modeSpeed', hard: 'modeHard', streak: 'modeStreak' };
  var BADGE = { first_challenge: 'bFirst', five_challenges: 'bFive', perfect: 'bPerfect', duel_win: 'bDuel' };

  function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }
  function fmtLeft(ms) {
    var s = Math.max(0, Math.floor(ms / 1000));
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }
  function startTimer() {
    stopTimer();
    timer = setInterval(function () {
      var q = ui.quiz;
      if (!q) return stopTimer();
      var left = q.endAt - Date.now();
      var span = document.getElementById('asx-left');
      if (span) span.textContent = fmtLeft(left);
      if (left <= 0) { stopTimer(); submitQuiz(); }
    }, 1000);
  }
  function loadChallenges() {
    return Promise.all([rpc('list_my_challenges'), rpc('list_my_badges')]).then(function (r) {
      ui.chList = r[0] || []; ui.badges = r[1] || [];
    });
  }
  function openQuiz(c) {
    var id = c.challenge_id;
    return rpc('start_challenge', { p_challenge: id }).then(function (s) {
      return rpc('get_challenge_questions', { p_challenge: id }).then(function (qs) {
        ui.quiz = {
          id: id, title: c.title, qs: qs || [], idx: 0, answers: {},
          endAt: new Date(s.started_at).getTime() + s.time_limit_sec * 1000
        };
        startTimer();
        render();
      });
    }).catch(function (e) { ui.banner = errText(e); render(); });
  }
  function submitQuiz() {
    var q = ui.quiz;
    if (!q) return;
    stopTimer();
    var answers = q.qs.map(function (x) {
      var c = q.answers[x.qpos];
      return { position: x.qpos, chosen: c === undefined ? null : c };
    });
    if (q.kind === 'war') {
      return rpc('submit_war', { p_war: q.id, p_answers: answers }).then(function (r) {
        ui.quiz = null;
        ui.banner = t('chDone') + ': ' + r.score + ' / ' + r.total;
        render();
      }).catch(function (e) { ui.quiz = null; ui.banner = errText(e); render(); });
    }
    return rpc('submit_challenge', { p_challenge: q.id, p_answers: answers }).then(function (r) {
      ui.quiz = null;
      ui.banner = t('chDone') + ': ' + r.score + ' / ' + r.total;
      return openResult(q.id);
    }).catch(function (e) { ui.quiz = null; ui.banner = errText(e); render(); });
  }
  function openResult(id) {
    return rpc('get_challenge_results', { p_challenge: id }).then(function (r) {
      ui.result = { id: id, data: r };
      render();
    }).catch(function (e) { ui.banner = errText(e); render(); });
  }
  function parseQ(line) {
    var p = line.split('|').map(function (x) { return x.trim(); });
    if (p.length < 4) return null;
    var choices = p.slice(1, -1).filter(Boolean);
    var ans = parseInt(p[p.length - 1], 10) - 1;
    if (!p[0] || choices.length < 2 || choices.length > 4 || !(ans >= 0 && ans < choices.length)) return null;
    return { body: p[0], choices: choices, answer_index: ans };
  }
  function badgesRow() {
    if (!ui.badges.length) return el('p', { class: 'asx-muted', text: t('chNoBadges') });
    return el('div', { class: 'asx-inline' }, ui.badges.map(function (b) {
      return el('span', { class: 'asx-tab on', text: BADGE[b.badge] ? t(BADGE[b.badge]) : b.badge });
    }));
  }
  function quizView() {
    var q = ui.quiz;
    if (!q.qs.length) return el('p', { class: 'asx-muted', text: t('loading') });
    var cur = q.qs[q.idx];
    var sel = q.answers[cur.qpos];
    var last = q.idx === q.qs.length - 1;
    var opts = (cur.choices || []).map(function (c, i) {
      return btn(String(c), function () { q.answers[cur.qpos] = i; render(); }, sel === i ? 'gold' : '');
    });
    return el('div', { class: 'asx-col' }, [
      el('div', { class: 'asx-inline' }, [
        el('strong', { text: q.title }),
        el('span', { id: 'asx-left', class: 'asx-muted', text: fmtLeft(q.endAt - Date.now()) })
      ]),
      el('div', { class: 'asx-card asx-col' }, [
        el('div', { class: 'asx-muted', text: (q.idx + 1) + ' / ' + q.qs.length }),
        el('div', { text: cur.body })
      ]),
      el('div', { class: 'asx-col' }, opts),
      el('div', { class: 'asx-inline' }, [
        q.idx > 0 ? btn('‹', function () { q.idx--; render(); }) : null,
        last
          ? btn(t('chSubmit'), function () { if (confirm(t('chConfirm'))) return submitQuiz(); }, 'gold')
          : btn('›', function () { q.idx++; render(); })
      ])
    ]);
  }
  function resultView() {
    var d = ui.result.data || {};
    var lb = d.leaderboard || [];
    var rev = d.review || [];
    return el('div', { class: 'asx-col' }, [
      btn(t('chBack'), function () { ui.result = null; loadChallenges().catch(function () {}).then(render); }),
      el('div', { class: 'asx-muted', text: t('chModeLbl') + ': ' + t(MODE_KEY[d.mode] || 'modeClassic') }),
      el('strong', { text: t('chLeader') }),
      el('div', { class: 'asx-col' }, lb.length ? lb.map(function (p) {
        return el('div', { class: 'asx-row' }, [
          el('b', { text: '#' + p.rank }),
          el('div', { class: 'asx-grow' }, [
            el('strong', { text: p.display_name || '—' }),
            el('div', { class: 'asx-muted', text: p.score + ' ✓' })
          ])
        ]);
      }) : [el('p', { class: 'asx-muted', text: t('chWaiting') })]),
      rev.length ? el('strong', { text: t('chReview') }) : null,
      el('div', { class: 'asx-col' }, rev.map(function (r, i) {
        return el('div', { class: 'asx-card asx-col' }, [
          el('strong', { text: (i + 1) + '. ' + (r.is_correct ? '✓' : '✗') }),
          r.explanation ? el('div', { class: 'asx-muted', text: r.explanation }) : null
        ]);
      }))
    ]);
  }
  function importPickView() {
    var packs = ui.packs || [];
    var rows = packs.map(function (p) {
      return el('div', { class: 'asx-row' }, [
        el('div', { class: 'asx-grow' }, [
          el('strong', { text: p.title || '—' }),
          el('div', { class: 'asx-muted', text: p.usable + ' ' + t('chUsable') + ' / ' + p.total })
        ]),
        p.usable ? btn(t('chPick'), function () {
          ui.imported = { title: p.title, questions: p.questions.slice(0, 20) };
          ui.importPick = false;
          render();
        }, 'gold') : null
      ]);
    });
    return el('div', { class: 'asx-col' }, [
      btn(t('chBack'), function () { ui.importPick = false; render(); }),
      el('strong', { text: t('chImportTitle') }),
      packs.length ? null : el('p', { class: 'asx-muted', text: t('chImportNone') })
    ].concat(rows));
  }
  function openImportPicker() {
    if (!window.apexExamBank) {
      ui.banner = t('chImportFail');
      return render();
    }
    return window.apexExamBank.list().then(function (packs) {
      ui.packs = packs;
      ui.importPick = true;
      render();
    }).catch(function () { ui.banner = t('chImportFail'); render(); });
  }

  function createView() {
    if (ui.importPick) return importPickView();
    var kind = el('select', { class: 'asx-input' }, ['daily', 'subject', 'weekly', 'duel', 'team_goal'].map(function (k) {
      return el('option', { value: k, text: t(KIND[k]) });
    }));
    var title = el('input', { class: 'asx-input', maxlength: 60, placeholder: t('chTitle') });
    var subject = el('input', { class: 'asx-input', maxlength: 60, placeholder: t('chSubjectF') });
    var days = el('input', { class: 'asx-input', type: 'number', min: 1, max: 7, value: 3 });
    var mins = el('input', { class: 'asx-input', type: 'number', min: 1, max: 60, value: 5 });
    var target = el('input', { class: 'asx-input', type: 'number', min: 5, max: 100000, value: 30 });
    var friend = el('select', { class: 'asx-input' }, [el('option', { value: '', text: t('chFriend') })].concat(
      ui.friends.map(function (f) {
        return el('option', { value: f.user_id, text: (f.display_name || '') + ' @' + (f.username || '') });
      })));
    var qs = el('textarea', { class: 'asx-input', rows: 6, placeholder: t('chQuestions') });
    var modeSel = el('select', { class: 'asx-input' }, [
      el('option', { value: 'classic', text: t('modeClassic') + ' — ' + t('modeClassicD') }),
      el('option', { value: 'speed', text: t('modeSpeed') + ' — ' + t('modeSpeedD') }),
      el('option', { value: 'hard', text: t('modeHard') + ' — ' + t('modeHardD') }),
      el('option', { value: 'streak', text: t('modeStreak') })
    ]);
    if (ui.preset) {
      kind.value = ui.preset.kind || 'duel';
      friend.value = ui.preset.friend || '';
    }
    var imported = ui.imported
      ? el('div', { class: 'asx-card asx-col' }, [
          el('div', { class: 'asx-muted', text: t('chImported') + ': ' + ui.imported.title + ' (' + ui.imported.questions.length + ')' }),
          btn(t('chClearImp'), function () { ui.imported = null; render(); })
        ])
      : btn(t('chImport'), function () { openImportPicker(); });
    return el('div', { class: 'asx-col' }, [
      btn(t('chBack'), function () { ui.chView = 'list'; render(); }),
      labeled(t('kind'), kind),
      labeled(t('chTitle'), title),
      labeled(t('chSubjectF'), subject),
      labeled(t('chDays'), days),
      labeled(t('chMinutes'), mins),
      labeled(t('tGoalTarget'), target),
      labeled(t('chFriend'), friend),
      imported,
      labeled(t('chMode'), modeSel),
      ui.imported ? null : labeled(t('chQuestions'), qs),
      btn(t('chCreate'), function () {
        var parsed;
        if (ui.imported) {
          parsed = ui.imported.questions;
        } else {
          parsed = qs.value.split('\n').map(function (l) { return l.trim(); }).filter(Boolean).map(parseQ);
          if (!parsed.length || parsed.some(function (p) { return !p; })) {
            ui.banner = ERR.invalid_question[lang()];
            return render();
          }
        }
        var args = {
          p_title: title.value.trim(),
          p_subject: subject.value.trim(),
          p_time_limit: parseInt(mins.value, 10) * 60,
          p_closes_at: new Date(Date.now() + parseInt(days.value, 10) * 86400000).toISOString(),
          p_questions: parsed
        };
        var call;
        if (kind.value === 'team_goal') {
          call = rpc('create_team_goal', Object.assign({ p_target: parseInt(target.value, 10) }, args));
        } else {
          call = rpc('create_challenge', Object.assign({
            p_kind: kind.value,
            p_invite: kind.value === 'duel' ? (friend.value || null) : null
          }, args));
        }
        return run(call.then(function (r) {
          var setMode = modeSel.value !== 'classic'
            ? rpc('set_challenge_mode', { p_challenge: r.id, p_mode: modeSel.value }) : Promise.resolve();
          return setMode.then(function () {
            ui.chView = 'list';
            ui.imported = null;
            ui.preset = null;
            ui.banner = r.join_code ? t('chCode') + ': ' + r.join_code : t('saved');
            return loadChallenges();
          });
        }), null);
      }, 'gold')
    ]);
  }

  function leagueView() {
    var L = ui.league || { days: 7, rows: [] };
    return el('div', { class: 'asx-col' }, [
      btn(t('chBack'), function () { ui.chView = 'list'; render(); }),
      el('div', { class: 'asx-inline' }, [
        btn(t('chLeagueBtn'), function () { loadLeague(7); }, L.days === 7 ? 'gold' : ''),
        btn(t('chMonthBtn'), function () { loadLeague(30); }, L.days === 30 ? 'gold' : '')
      ]),
      el('div', { class: 'asx-col' }, L.rows.length ? L.rows.map(function (p, i) {
        return el('div', { class: 'asx-row' }, [
          el('b', { text: '#' + (i + 1) }),
          el('div', { class: 'asx-grow' }, [
            el('strong', { text: p.display_name || '—' }),
            el('div', { class: 'asx-muted', text: (p.points || 0) + ' ' + t('pts') })
          ])
        ]);
      }) : [el('p', { class: 'asx-muted', text: t('chWaiting') })])
    ]);
  }
  function loadLeague(days) {
    return rpc('get_weekly_league', { p_days: days }).then(function (r) {
      ui.league = { days: days, rows: r || [] };
      ui.chView = 'league';
      render();
    }).catch(function (e) { ui.banner = errText(e); render(); });
  }

  function improveView() {
    var I = ui.improve || { rows: [], subject: '' };
    var subj = el('input', { class: 'asx-input', maxlength: 60, placeholder: t('chSubjectQ'), value: I.subject || '' });
    return el('div', { class: 'asx-col' }, [
      btn(t('chBack'), function () { ui.chView = 'list'; render(); }),
      el('div', { class: 'asx-inline' }, [subj, btn(t('search'), function () { loadImprove(subj.value.trim()); }, 'gold')]),
      el('p', { class: 'asx-muted', text: t('chImprovedTxt') }),
      el('div', { class: 'asx-col' }, I.rows.length ? I.rows.map(function (p, i) {
        var d = p.delta || 0;
        return el('div', { class: 'asx-row' }, [
          el('b', { text: '#' + (i + 1) }),
          el('div', { class: 'asx-grow' }, [
            el('strong', { text: p.display_name || '—' }),
            el('div', { class: 'asx-muted', dir: 'ltr', text: p.first_pct + '% → ' + p.last_pct + '%  (' + (d >= 0 ? '+' : '') + d + ')' })
          ])
        ]);
      }) : [el('p', { class: 'asx-muted', text: t('chWaiting') })])
    ]);
  }
  function loadImprove(subject) {
    return rpc('get_improvement_board', { p_subject: subject || null }).then(function (r) {
      ui.improve = { subject: subject, rows: r || [] };
      ui.chView = 'improve';
      render();
    }).catch(function (e) { ui.banner = errText(e); render(); });
  }

  function challengesList() {
    if (!ui.chList.length) return [el('p', { class: 'asx-muted', text: t('chNone') })];
    return ui.chList.map(function (c) {
      var due = new Date(c.closes_at).getTime() <= Date.now();
      var acts = [];
      if (c.my_status === 'invited') {
        acts.push(btn(t('accept'), function () { return run(rpc('accept_invite', { p_challenge: c.challenge_id }), 'saved'); }, 'gold'));
        acts.push(btn(t('reject'), function () { return run(rpc('decline_invite', { p_challenge: c.challenge_id }), 'saved'); }, 'danger'));
      } else if (c.finished || due) {
        acts.push(btn(t('chResults'), function () { openResult(c.challenge_id); }));
      } else {
        acts.push(btn(t('chStart'), function () { openQuiz(c); }, 'gold'));
      }
      if (c.kind === 'team_goal' && c.my_status !== 'invited') {
        acts.push(btn(t('chTeamBtn'), function () {
          rpc('team_goal_progress', { p_challenge: c.challenge_id }).then(function (r) {
            ui.banner = t('chTeamProg') + ': ' + r.total + ' / ' + r.target + (r.reached ? ' ✓' : '');
            render();
          }).catch(function (e) { ui.banner = errText(e); render(); });
        }));
      }
      if (c.join_code) acts.push(btn(t('copy'), function () { copyText(c.join_code); }));
      var status = c.my_status === 'invited' ? t('chInvited')
        : (c.finished ? (t('chFinished') + ': ' + c.my_score) : (due ? t('chClosed') : t('chOpen')));
      var kindLabel = KIND[c.kind] ? t(KIND[c.kind]) : c.kind;
      return el('div', { class: 'asx-card asx-col' }, [
        el('div', { class: 'asx-inline' }, [el('strong', { text: c.title }), el('span', { class: 'asx-muted', text: kindLabel })]),
        el('div', { class: 'asx-muted', text: status + ' · ' + (c.member_count || 0) + ' · ' + (c.creator_name || '') }),
        el('div', { class: 'asx-actions' }, acts)
      ]);
    });
  }

  function challengesTab() {
    if (ui.quiz) return quizView();
    if (ui.result) return resultView();
    if (ui.chView === 'create') return createView();
    if (ui.chView === 'league') return leagueView();
    if (ui.chView === 'improve') return improveView();
    var code = el('input', { class: 'asx-input', dir: 'ltr', placeholder: 'APX-XXXXXX', maxlength: 12 });
    return el('div', { class: 'asx-col' }, [
      el('div', { class: 'asx-inline' }, [
        btn(t('chNew'), function () { ui.chView = 'create'; render(); }, 'gold'),
        btn(t('chReviewBtn'), function () {
          var closes = new Date(Date.now() + 3 * 86400000).toISOString();
          return run(rpc('create_review_challenge', { p_title: t('chReviewBtn'), p_time_limit: 600, p_closes_at: closes }).then(function (r) {
            ui.banner = r.join_code ? t('chCode') + ': ' + r.join_code : t('saved');
            return loadChallenges();
          }), null);
        })
      ]),
      el('div', { class: 'asx-inline' }, [
        btn(t('chLeagueBtn'), function () { loadLeague(7); }),
        btn(t('chImproveBtn'), function () { loadImprove(''); })
      ]),
      el('strong', { text: t('chJoin') }),
      el('div', { class: 'asx-inline' }, [
        code,
        btn(t('join'), function () { return run(rpc('join_by_code', { p_code: code.value.trim() }), 'saved'); })
      ]),
      el('strong', { text: t('chBadges') }),
      badgesRow(),
      el('strong', { text: t('chList') })
    ].concat(challengesList()));
  }

  /* ---------- Tribe wars (phase 7, batch 1) ---------- */
  function openWar(w) {
    return rpc('start_war', { p_war: w.war_id }).then(function (s) {
      return rpc('get_war_questions', { p_war: w.war_id }).then(function (qs) {
        ui.quiz = {
          id: w.war_id, kind: 'war', title: w.title, qs: qs || [], idx: 0, answers: {},
          endAt: Math.min(new Date(s.started_at).getTime() + s.time_limit_sec * 1000, new Date(s.ends_at).getTime())
        };
        startTimer();
        render();
      });
    }).catch(function (e) { ui.banner = errText(e); render(); });
  }
  function warCreateView() {
    var q = el('input', { class: 'asx-input', maxlength: 30, placeholder: t('warSearchPh') });
    var picks = el('div', { class: 'asx-col' });
    var target = { id: null, name: '' };
    var pickedLbl = el('div', { class: 'asx-muted', text: '' });
    function search() {
      picks.textContent = '';
      rpc('search_tribes', { p_query: q.value.trim() }).then(function (rows) {
        rows.forEach(function (x) {
          picks.appendChild(btn((x.logo || '🦁') + ' ' + x.name, function () {
            target.id = x.tribe_id; target.name = x.name;
            pickedLbl.textContent = t('warPick') + ': ' + x.name;
          }));
        });
      }).catch(function (e) { ui.banner = errText(e); render(); });
    }
    var title = el('input', { class: 'asx-input', maxlength: 60, placeholder: t('chTitle') });
    var start = el('input', { class: 'asx-input', type: 'datetime-local' });
    var mins = el('input', { class: 'asx-input', type: 'number', min: 5, max: 120, value: 20 });
    var qs = el('textarea', { class: 'asx-input', rows: 6, placeholder: t('chQuestions') });
    return el('div', { class: 'asx-col' }, [
      btn(t('chBack'), function () { ui.warView = null; render(); }),
      el('strong', { text: t('warNew') }),
      el('div', { class: 'asx-inline' }, [q, btn(t('search'), search)]),
      picks, pickedLbl,
      labeled(t('chTitle'), title),
      labeled(t('warStart'), start),
      labeled(t('warMinutes'), mins),
      labeled(t('chQuestions'), qs),
      btn(t('chCreate'), function () {
        if (!target.id) { ui.banner = t('warPick'); return render(); }
        var parsed = qs.value.split('\n').map(function (l) { return l.trim(); }).filter(Boolean).map(parseQ);
        if (!parsed.length || parsed.some(function (p) { return !p; })) { ui.banner = ERR.invalid_question[lang()]; return render(); }
        if (!start.value) { ui.banner = ERR.invalid_start[lang()]; return render(); }
        return run(rpc('create_tribe_war', {
          p_target: target.id, p_title: title.value.trim(),
          p_starts: new Date(start.value).toISOString(),
          p_minutes: parseInt(mins.value, 10), p_questions: parsed
        }).then(function () { ui.warView = null; ui.banner = t('warSent'); return loadWars(); }), null);
      }, 'gold')
    ]);
  }
  function loadWars() {
    return rpc('list_my_tribe_wars').then(function (r) { ui.wars = r || []; });
  }
  function warsBlock() {
    if (ui.warView === 'create') return [warCreateView()];
    var canCreate = ui.tribe && ui.tribe.tribe && ROLE_RANK[ui.tribe.my_role] >= 3;
    var wars = ui.wars || [];
    var rows = wars.length ? wars.map(function (w) {
      var acts = [];
      if (w.can_respond) {
        acts.push(btn(t('warAccept'), function () { return run(rpc('respond_tribe_war', { p_war: w.war_id, p_accept: true }).then(loadWars), 'warAccepted'); }, 'gold'));
        acts.push(btn(t('warDecline'), function () { return run(rpc('respond_tribe_war', { p_war: w.war_id, p_accept: false }).then(loadWars), 'saved'); }, 'danger'));
      }
      var now = Date.now();
      var inWindow = w.status === 'active' && now >= new Date(w.starts_at).getTime() && now < new Date(w.ends_at).getTime();
      if (inWindow && !w.my_done) acts.push(btn(t('warPlay'), function () { openWar(w); }, 'gold'));
      acts.push(btn(t('warResults'), function () {
        rpc('get_war', { p_war: w.war_id }).then(function (g) {
          ui.banner = g.tribe_a.name + ' ' + g.score_a + ' : ' + g.score_b + ' ' + g.tribe_b.name
            + (g.now_done ? (g.winner ? ' — ' + t('warWinner') : ' — ' + t('warDraw')) : '');
          render();
        }).catch(function (e) { ui.banner = errText(e); render(); });
      }));
      return el('div', { class: 'asx-card asx-col' }, [
        el('strong', { text: w.title }),
        el('div', { class: 'asx-muted', text: w.tribe_a_name + ' vs ' + w.tribe_b_name + ' · ' + w.status }),
        el('div', { class: 'asx-actions' }, acts)
      ]);
    }) : [el('p', { class: 'asx-muted', text: t('warNone') })];
    return [
      el('strong', { text: t('warTitle') }),
      canCreate ? btn(t('warNew'), function () { ui.warView = 'create'; render(); }, 'gold') : null
    ].concat(rows);
  }

  /* ---------- Tribes (phase 4) ---------- */
  var ROLE_LABEL = { leader: 'trRoleLeader', deputy: 'trRoleDeputy', moderator: 'trRoleMod', member: 'trRoleMember' };
  var ROLE_RANK = { leader: 4, deputy: 3, moderator: 2, member: 1 };
  var JM = { open: 'jmOpen', request: 'jmRequest', invite_only: 'jmInvite' };

  function loadTribe() {
    return Promise.all([rpc('my_tribe'), rpc('list_my_tribe_invites')]).then(function (r) {
      ui.tribe = r[0] || { tribe: null };
      ui.tribeInvites = r[1] || [];
      var T = ui.tribe;
      if (T.tribe && ROLE_RANK[T.my_role] >= 2) {
        return rpc('list_tribe_requests', { p_tribe: T.tribe.id }).then(function (q) { ui.tribeReq = q || []; });
      }
      ui.tribeReq = [];
    });
  }
  function rankingList() {
    var box = el('div', { class: 'asx-col' });
    rpc('tribe_ranking', { p_days: 7 }).then(function (rows) {
      if (!rows.length) box.appendChild(el('p', { class: 'asx-muted', text: t('chNone') }));
      rows.forEach(function (x, i) {
        box.appendChild(el('div', { class: 'asx-row' }, [
          el('b', { text: '#' + (i + 1) }),
          el('span', { text: x.logo || '🦁' }),
          el('div', { class: 'asx-grow', text: x.name + ' · ' + x.member_count + ' · ' + x.points + ' ' + t('pts') })
        ]));
      });
    }).catch(function () {});
    return box;
  }
  function invitesBlock() {
    var inv = ui.tribeInvites || [];
    if (!inv.length) return [];
    return [el('strong', { text: t('trInvites') })].concat(inv.map(function (x) {
      return el('div', { class: 'asx-card asx-col' }, [
        el('strong', { text: (x.logo || '🦁') + ' ' + x.name }),
        el('div', { class: 'asx-muted', text: x.inviter_name || '' }),
        el('div', { class: 'asx-actions' }, [
          btn(t('accept'), function () {
            return run(rpc('respond_tribe_invite', { p_tribe: x.tribe_id, p_accept: true }).then(function () { return loadTribe(); }), 'trJoined');
          }, 'gold'),
          btn(t('reject'), function () {
            return run(rpc('respond_tribe_invite', { p_tribe: x.tribe_id, p_accept: false }).then(function () { return loadTribe(); }), 'saved');
          }, 'danger')
        ])
      ]);
    }));
  }
  function noTribeView() {
    var name = el('input', { class: 'asx-input', maxlength: 30, placeholder: t('trName') });
    var desc = el('input', { class: 'asx-input', maxlength: 300, placeholder: t('trDesc') });
    var logo = el('input', { class: 'asx-input', maxlength: 16, placeholder: '🦁' });
    var max = el('input', { class: 'asx-input', type: 'number', min: 2, max: 200, value: 30 });
    var mode = el('select', { class: 'asx-input' }, ['request', 'open', 'invite_only'].map(function (m) {
      return el('option', { value: m, text: t(JM[m]) });
    }));
    var q = el('input', { class: 'asx-input', maxlength: 30, placeholder: t('trSearch') });
    var list = el('div', { class: 'asx-col' });
    function search() {
      list.textContent = '';
      rpc('search_tribes', { p_query: q.value.trim() }).then(function (rows) {
        if (!rows.length) list.appendChild(el('p', { class: 'asx-muted', text: t('chNone') }));
        rows.forEach(function (x) {
          list.appendChild(el('div', { class: 'asx-row' }, [
            el('span', { text: x.logo || '🦁' }),
            el('div', { class: 'asx-grow' }, [
              el('strong', { text: x.name }),
              el('div', { class: 'asx-muted', text: x.member_count + ' / ' + x.max_members + ' · ' + t(JM[x.join_mode]) })
            ]),
            x.join_mode === 'invite_only' ? null : btn(x.join_mode === 'open' ? t('trJoinBtn') : t('trRequest'), function () {
              return run(rpc('request_join', { p_tribe: x.tribe_id }).then(function (r) {
                ui.banner = r.status === 'joined' ? t('trJoined') : t('trRequested');
                return loadTribe();
              }), null);
            }, 'gold')
          ]));
        });
      }).catch(function (e) { ui.banner = errText(e); render(); });
    }
    q.addEventListener('keydown', function (e) { if (e.key === 'Enter') search(); });
    return el('div', { class: 'asx-col' }, [
      el('strong', { text: t('trNone') }),
      el('strong', { text: t('trCreate') }),
      labeled(t('trName'), name),
      labeled(t('trDesc'), desc),
      labeled(t('trLogo'), logo),
      labeled(t('trMax'), max),
      labeled(t('trJoinMode'), mode),
      btn(t('trCreate'), function () {
        return run(rpc('create_tribe', {
          p_name: name.value.trim(), p_description: desc.value.trim(),
          p_logo: logo.value.trim(), p_max: parseInt(max.value, 10), p_join_mode: mode.value
        }).then(function () { ui.banner = t('saved'); return loadTribe(); }), null);
      }, 'gold'),
      el('strong', { text: t('trSearch') }),
      el('div', { class: 'asx-inline' }, [q, btn(t('search'), search)]),
      list
    ].concat(invitesBlock(), [el('strong', { text: t('trRanking') }), rankingList()]));
  }
  function roleSelect(m) {
    var s = el('select', { class: 'asx-input' }, ['deputy', 'moderator', 'member'].map(function (r) {
      return el('option', { value: r, text: t(ROLE_LABEL[r]), selected: r === m.role });
    }));
    s.addEventListener('change', function () {
      try { requireSocialApproval('set_member_role'); } catch (e) { s.value = m.role; return; }
      return run(rpc('set_member_role', { p_user: m.user_id, p_role: s.value }), 'saved');
    });
    return s;
  }
  function inTribeView(T) {
    var tb = T.tribe, my = T.my_role, rank = ROLE_RANK[my] || 0;
    var members = T.members || [];
    var memberRows = members.map(function (m) {
      var acts = [];
      var mrank = ROLE_RANK[m.role] || 1;
      if (my === 'leader' && m.role !== 'leader') {
        acts.push(roleSelect(m));
        acts.push(btn(t('trTransfer'), function () {
          if (confirm(t('trConfirmTransfer'))) return run(rpc('transfer_leadership', { p_user: m.user_id }), 'saved');
        }));
      }
      if ((my === 'leader' && m.role !== 'leader') || (rank >= 2 && rank > mrank)) {
        acts.push(btn(t('trRemove'), function () {
          if (confirm(t('trConfirmRemove'))) return run(rpc('remove_member', { p_user: m.user_id }), 'saved');
        }, 'danger'));
      }
      var row = personRow(m, acts);
      row.appendChild(el('div', { class: 'asx-muted', text: t(ROLE_LABEL[m.role]) + ' · ' + (m.points_week || 0) + ' ' + t('trPoints') }));
      return row;
    });
    var reqs = (rank >= 2 && (ui.tribeReq || []).length) ? [el('strong', { text: t('trRequests') })].concat(
      ui.tribeReq.map(function (r) {
        return personRow(r, [
          btn(t('accept'), function () { return run(rpc('decide_request', { p_tribe: tb.id, p_user: r.user_id, p_accept: true }), 'saved'); }, 'gold'),
          btn(t('reject'), function () { return run(rpc('decide_request', { p_tribe: tb.id, p_user: r.user_id, p_accept: false }), 'saved'); }, 'danger')
        ]);
      })) : [];
    var invite = null;
    if (rank >= 3) {
      var sel = el('select', { class: 'asx-input' }, [el('option', { value: '', text: t('trInviteFriend') })].concat(
        ui.friends.map(function (f) {
          return el('option', { value: f.user_id, text: (f.display_name || '') + ' @' + (f.username || '') });
        })));
      invite = el('div', { class: 'asx-inline' }, [
        sel,
        btn(t('trInviteFriend'), function () {
          if (!sel.value) return;
          return run(rpc('invite_to_tribe', { p_tribe: tb.id, p_user: sel.value }), 'saved');
        }, 'gold')
      ]);
    }
    return el('div', { class: 'asx-col' }, [
      el('div', { class: 'asx-card asx-col' }, [
        el('div', { class: 'asx-inline' }, [
          el('span', { text: tb.logo || '🦁' }),
          el('strong', { text: tb.name }),
          el('span', { class: 'asx-muted', text: t(ROLE_LABEL[my]) })
        ]),
        tb.description ? el('div', { class: 'asx-muted', text: tb.description }) : null,
        el('div', { class: 'asx-muted', text: members.length + ' / ' + tb.max_members + ' · ' + (T.points_week || 0) + ' ' + t('trPoints') })
      ]),
      invite,
      el('strong', { text: t('trMembers') })
    ].concat(memberRows, reqs, [
      btn(t('trLeave'), function () {
        if (confirm(t('trConfirmLeave'))) {
          return run(rpc('leave_tribe').then(function () { ui.tribe = null; return loadTribe(); }), 'saved');
        }
      }, 'danger'),
      el('strong', { text: t('trRanking') }),
      rankingList()
    ]));
  }
  function tribeTab() {
    var T = ui.tribe || { tribe: null };
    if (!T.tribe) return noTribeView();
    var v = inTribeView(T);
    warsBlock().forEach(function (x) { v.appendChild(x); });
    return v;
  }

  /* ---------- Messages (phase 5: private + tribe chat) ---------- */
  var chatTimer = null;
  function stopChatTimer() { if (chatTimer) { clearInterval(chatTimer); chatTimer = null; } }
  function startChatTimer() {
    stopChatTimer();
    chatTimer = setInterval(function () {
      if (!ui.chat || ui.tab !== 'chat') return stopChatTimer(); if (document.hidden) return; /* v5.416 data: no 8s poll while hidden */
      refreshMsgs();
    }, 8000);
  }
  function loadConvs() {
    return rpc('list_conversations').then(function (r) { ui.convs = r || []; });
  }
  function refreshMsgs() {
    var C = ui.chat;
    if (!C || ui.tab !== 'chat') return Promise.resolve();
    var before = C.msgs.length ? C.msgs[C.msgs.length - 1].id : null;
    var p = C.view === 'dm' ? rpc('list_dm', { p_user: C.peer.id, p_limit: 40 }) : rpc('list_tribe_msgs', { p_limit: 40 });
    return p.then(function (rows) {
      C.msgs = (rows || []).slice().reverse();
      var after = C.msgs.length ? C.msgs[C.msgs.length - 1].id : null;
      var done = function () { if (before !== after) render(); };
      if (C.view === 'dm' && before !== after) return rpc('mark_dm_read', { p_user: C.peer.id }).then(done); /* v5.416 data: no write per poll */
      done();
    }).catch(function () {});
  }
  function openDm(peer) {
    ui.chat = { view: 'dm', peer: peer, msgs: [] };
    return refreshMsgs().then(function () { startChatTimer(); render(); });
  }
  function openTribeChat() {
    ui.chat = { view: 'tribe', msgs: [] };
    return refreshMsgs().then(function () { startChatTimer(); render(); });
  }
  function sendChat(text) {
    var C = ui.chat; if (!C) return Promise.resolve(false);
    var body;
    try { body = validateMsg(text); } catch (e) { ui.banner = errText(e); render(); return Promise.resolve(false); }
    var ctx = C.view === 'dm' ? ('dm:' + C.peer.id) : 'tribe';
    var p = C.view === 'dm' ? sendMsg('send_dm', { p_user: C.peer.id, p_body: body }, ctx) : sendMsg('send_tribe_msg', { p_body: body }, ctx);
    render(); // show the pending bubble immediately
    return p.then(function () { return refreshMsgs().then(function () { render(); }); })
      .catch(function (e) { ui.banner = errText(e); render(); return false; });
  }
  function chatTab() {
    if (ui.chat && (ui.chat.view === 'dm' || ui.chat.view === 'tribe')) return chatThread();
    var inT = ui.tribe && ui.tribe.tribe;
    var rows = (ui.convs || []).map(function (c) {
      return personRow({ display_name: c.display_name, username: c.username, avatar_url: c.avatar_url }, [
        c.unread ? el('span', { class: 'asx-tab on', text: String(c.unread) }) : null,
        btn(t('chatOpen'), function () { openDm({ id: c.peer_id, name: c.display_name }); }, 'gold')
      ]);
    });
    return el('div', { class: 'asx-col' }, [
      inT
        ? btn(t('chatTribe') + ' · ' + ui.tribe.tribe.name, function () { openTribeChat(); }, 'gold')
        : el('p', { class: 'asx-muted', text: t('chatNoTribe') }),
      el('strong', { text: t('chatFriends') })
    ].concat(rows.length ? rows : [el('p', { class: 'asx-muted', text: t('chatNoFriends') })]));
  }
  function chatThread() {
    var C = ui.chat;
    var title = C.view === 'dm' ? C.peer.name : (ui.tribe && ui.tribe.tribe ? ui.tribe.tribe.name : '');
    var canMod = ui.tribe && ROLE_RANK[ui.tribe.my_role] >= 2;
    var me = ui.me && ui.me.id;
    var list = el('div', { class: 'asx-chatlist' }, C.msgs.map(function (m) {
      var mine = m.sender_id === me;
      var canDel = !m.deleted && (mine || (C.view === 'tribe' && canMod));
      if (!mine && !m.deleted && isMuted(m.sender_id) && !(ui.shownMuted && ui.shownMuted[m.id])) {
        return el('div', { class: 'asx-card asx-col asx-bub them' }, [
          el('div', { class: 'asx-muted', text: t('mutedMsg') }),
          btn(t('showAnyway'), function () { ui.shownMuted = ui.shownMuted || {}; ui.shownMuted[m.id] = 1; render(); })
        ]);
      }
      return el('div', { class: 'asx-card asx-col asx-bub ' + (mine ? 'me' : 'them') }, [
        (C.view === 'tribe' && !mine) ? el('div', { class: 'asx-muted', text: m.sender_name || '' }) : null,
        el('div', { text: m.deleted ? t('chatDeleted') : (m.body || '') }),
        el('div', { class: 'asx-muted', text: new Date(m.created_at).toLocaleTimeString(lang() ? 'en-GB' : 'ar', { hour: '2-digit', minute: '2-digit' }) }),
        canDel ? btn(t('chatDelete'), function () {
          if (confirm(t('chatConfirmDel'))) {
            return rpc('delete_chat_message', { p_id: m.id }).then(function () { return refreshMsgs(); }).catch(function (e) { ui.banner = errText(e); render(); });
          }
        }, 'danger') : null,
        (!mine && !m.deleted) ? btn(t('chatReport'), function () {
          var r = prompt(t('reason'));
          if (r && r.trim().length >= 5) {
            return rpc('report_message', { p_message: m.id, p_reason: r.trim() }).then(function () {
              ui.banner = t('reported'); render();
            }).catch(function (e) { ui.banner = errText(e); render(); });
          }
        }) : null
      ]);
    }));
    pendingFor(C.view === 'dm' ? ('dm:' + C.peer.id) : 'tribe').forEach(function (p) {
      list.appendChild(el('div', { class: 'asx-card asx-col asx-bub me' }, [
        el('div', { text: p.body.p_body }),
        el('div', { class: 'asx-muted', text: p.queued ? t('queuedMsg') : t('pendingMsg') })
      ]));
    });
    setTimeout(function () { list.scrollTop = list.scrollHeight; }, 0);
    var input = el('textarea', { class: 'asx-input', rows: 2, maxlength: 1000, placeholder: t('chatType') });
    var muteBtn = C.view === 'dm' ? btn(isMuted(C.peer.id) ? t('unmute') : t('mute'), function () { toggleMute(C.peer.id); render(); }) : null;
    return el('div', { class: 'asx-col' }, [
      btn(t('chBack'), function () {
        stopChatTimer(); ui.chat = null;
        loadConvs().catch(function () {}).then(render);
      }),
      el('div', { class: 'asx-inline' }, [el('strong', { text: title }), muteBtn]),
      list,
      el('div', { class: 'asx-inline' }, [
        input,
        btn(t('chatSend'), function () {
          var v = input.value;
          return sendChat(v).then(function (ok) { if (ok !== false) input.value = ''; });
        }, 'gold')
      ])
    ]);
  }

  /* ---------- Groups (phase 6, batch 1) ---------- */
  var groupTimer = null;
  function stopGroupTimer() { if (groupTimer) { clearInterval(groupTimer); groupTimer = null; } }
  function startGroupTimer() {
    stopGroupTimer();
    groupTimer = setInterval(function () {
      if (!ui.group || ui.tab !== 'groups') return stopGroupTimer(); if (document.hidden) return; /* v5.416 data */
      refreshGroupMsgs();
    }, 8000);
  }
  function loadGroups() {
    return rpc('list_my_groups').then(function (r) { ui.groups = r || []; });
  }
  function refreshGroupMsgs() {
    var g = ui.group;
    if (!g || ui.tab !== 'groups') return Promise.resolve();
    var before = ui.grMsgs.length ? ui.grMsgs[ui.grMsgs.length - 1].id : null;
    return rpc('list_group_msgs', { p_group: g.id, p_limit: 40 }).then(function (rows) {
      ui.grMsgs = (rows || []).slice().reverse();
      var after = ui.grMsgs.length ? ui.grMsgs[ui.grMsgs.length - 1].id : null;
      if (before !== after) render();
    }).catch(function () {});
  }
  function openGroup(g) {
    ui.group = g; ui.grMsgs = []; ui.grView = 'thread';
    return rpc('list_group_msgs', { p_group: g.id, p_limit: 40 }).then(function (rows) {
      ui.grMsgs = (rows || []).slice().reverse();
      startGroupTimer(); render();
    }).catch(function (e) { ui.banner = errText(e); render(); });
  }
  function roleLabel(r) { return t(r === 'owner' ? 'grRoleOwner' : r === 'admin' ? 'grRoleAdmin' : 'grRoleMember'); }
  function groupsTab() {
    if (ui.grView === 'thread' && ui.group) return groupThread();
    if (ui.grView === 'create') return createGroupView();
    var code = el('input', { class: 'asx-input', dir: 'ltr', placeholder: 'GRP-XXXXXX', maxlength: 12 });
    var q = el('input', { class: 'asx-input', maxlength: 40, placeholder: t('grSearchPh') });
    var results = el('div', { class: 'asx-col' });
    function searchPublic() {
      results.textContent = '';
      rpc('search_groups', { p_query: q.value.trim() }).then(function (rows) {
        if (!rows.length) results.appendChild(el('p', { class: 'asx-muted', text: t('chNone') }));
        rows.forEach(function (g) {
          results.appendChild(el('div', { class: 'asx-row' }, [
            el('span', { text: g.logo || '📚' }),
            el('div', { class: 'asx-grow' }, [
              el('strong', { text: g.name }),
              el('div', { class: 'asx-muted', text: (g.subject || '') + ' · ' + g.member_count + ' / ' + g.max_members })
            ]),
            btn(t('grJoin'), function () {
              return run(rpc('join_group', { p_group: g.group_id }).then(function () { return loadGroups(); }), 'saved');
            }, 'gold')
          ]));
        });
      }).catch(function (e) { ui.banner = errText(e); render(); });
    }
    q.addEventListener('keydown', function (e) { if (e.key === 'Enter') searchPublic(); });
    return el('div', { class: 'asx-col' }, [
      btn(t('grNew'), function () { ui.grView = 'create'; render(); }, 'gold'),
      el('strong', { text: t('grJoinCode') }),
      el('div', { class: 'asx-inline' }, [
        code,
        btn(t('grJoin'), function () {
          return run(rpc('join_group_by_code', { p_code: code.value.trim() }).then(function () { return loadGroups(); }), 'saved');
        })
      ]),
      el('strong', { text: t('grMy') })
    ].concat(
      ui.groups.length ? ui.groups.map(function (g) {
        return el('div', { class: 'asx-card asx-col' }, [
          el('div', { class: 'asx-inline' }, [
            el('span', { text: g.logo || '📚' }),
            el('strong', { text: g.name }),
            el('span', { class: 'asx-muted', text: roleLabel(g.my_role) })
          ]),
          el('div', { class: 'asx-muted', text: (g.subject || '') + ' · ' + g.member_count + ' ' + t('grMembers') }),
          el('div', { class: 'asx-actions' }, [
            btn(t('chatOpen'), function () { openGroup({ id: g.group_id, name: g.name, role: g.my_role, code: g.join_code }); }, 'gold'),
            g.join_code ? btn(t('grCode'), function () { copyText(g.join_code); }) : null
          ])
        ]);
      }) : [el('p', { class: 'asx-muted', text: t('grNone') })]
    ).concat([
      el('strong', { text: t('grSearchPh') }),
      el('div', { class: 'asx-inline' }, [q, btn(t('search'), searchPublic)]),
      results
    ]));
  }
  function createGroupView() {
    var name = el('input', { class: 'asx-input', maxlength: 40, placeholder: t('grName') });
    var desc = el('input', { class: 'asx-input', maxlength: 300, placeholder: t('grDesc') });
    var subj = el('input', { class: 'asx-input', maxlength: 60, placeholder: t('grSubject') });
    var kind = el('select', { class: 'asx-input' }, [
      el('option', { value: 'private', text: t('grPriv') }),
      el('option', { value: 'public', text: t('grPub') })
    ]);
    var max = el('input', { class: 'asx-input', type: 'number', min: 2, max: 500, value: 30 });
    return el('div', { class: 'asx-col' }, [
      btn(t('chBack'), function () { ui.grView = 'list'; render(); }),
      labeled(t('grName'), name), labeled(t('grDesc'), desc), labeled(t('grSubject'), subj),
      labeled(t('grKind'), kind), labeled(t('grMax'), max),
      btn(t('grCreate'), function () {
        return run(rpc('create_group', {
          p_name: name.value.trim(), p_description: desc.value.trim(), p_kind: kind.value,
          p_subject: subj.value.trim(), p_max: parseInt(max.value, 10), p_logo: ''
        }).then(function (r) {
          ui.grView = 'list';
          ui.banner = t('grCode') + ': ' + r.join_code;
          return loadGroups();
        }), null);
      }, 'gold')
    ]);
  }
  function groupThread() {
    var g = ui.group;
    var canMod = g.role === 'owner' || g.role === 'admin';
    var list = el('div', { class: 'asx-chatlist' }, ui.grMsgs.map(function (m) {
      var mine = m.sender_id === (ui.me && ui.me.id);
      var pinBtn = (canMod && !m.deleted) ? btn(m.pinned ? t('grUnpin') : t('grPin'), function () {
        return rpc('pin_group_msg', { p_id: m.id, p_pin: !m.pinned }).then(refreshGroupMsgs).catch(function (e) { ui.banner = errText(e); render(); });
      }) : null;
      var delBtn = (!m.deleted && (mine || canMod)) ? btn(t('grDelete'), function () {
        if (confirm(t('chatConfirmDel'))) return rpc('delete_group_msg', { p_id: m.id }).then(refreshGroupMsgs).catch(function (e) { ui.banner = errText(e); render(); });
      }, 'danger') : null;
      if (!mine && !m.deleted && isMuted(m.sender_id) && !(ui.shownMuted && ui.shownMuted[m.id])) {
        return el('div', { class: 'asx-card asx-col asx-bub them' }, [
          el('div', { class: 'asx-muted', text: t('mutedMsg') }),
          btn(t('showAnyway'), function () { ui.shownMuted = ui.shownMuted || {}; ui.shownMuted[m.id] = 1; render(); })
        ]);
      }
      return el('div', { class: 'asx-card asx-col asx-bub ' + (mine ? 'me' : 'them') }, [
        m.pinned ? el('div', { class: 'asx-muted', text: '📌' }) : null,
        mine ? null : el('div', { class: 'asx-muted', text: m.sender_name || '' }),
        el('div', { text: m.deleted ? t('chatDeleted') : (m.body || '') }),
        el('div', { class: 'asx-actions' }, [pinBtn, delBtn])
      ]);
    }));
    pendingFor('group:' + g.id).forEach(function (p) {
      list.appendChild(el('div', { class: 'asx-card asx-col asx-bub me' }, [
        el('div', { text: p.body.p_body }),
        el('div', { class: 'asx-muted', text: p.queued ? t('queuedMsg') : t('pendingMsg') })
      ]));
    });
    if (!ui.grMsgs.length && !pendingFor('group:' + g.id).length) list.appendChild(el('p', { class: 'asx-muted', text: t('grNoMsgs') }));
    setTimeout(function () { list.scrollTop = list.scrollHeight; }, 0);
    var input = el('textarea', { class: 'asx-input', rows: 2, maxlength: 1000, placeholder: t('grType') });
    var info = el('div', { class: 'asx-muted', text: g.name + ' · ' + roleLabel(g.role) });
    return el('div', { class: 'asx-col' }, [
      btn(t('chBack'), function () { stopGroupTimer(); ui.group = null; ui.grView = 'list'; loadGroups().catch(function () {}).then(render); }),
      info,
      list,
      el('div', { class: 'asx-inline' }, [
        input,
        btn(t('grSend'), function () {
          var body;
          try { body = validateMsg(input.value); } catch (e) { ui.banner = errText(e); render(); return; }
          input.value = '';
          var sendP = sendMsg('send_group_msg', { p_group: g.id, p_body: body }, 'group:' + g.id)
            .then(function () { return refreshGroupMsgs(); })
            .catch(function (e) { ui.banner = errText(e); input.value = body; render(); });
          render(); return sendP;
        }, 'gold')
      ]),
      el('div', { class: 'asx-actions' }, [
        btn(t('grLeave'), function () {
          if (confirm(t('grConfirmLeave'))) {
            return rpc('leave_group', { p_group: g.id }).then(function () { stopGroupTimer(); ui.group = null; ui.grView = 'list'; return loadGroups(); }).then(render).catch(function (e) { ui.banner = errText(e); render(); });
          }
        }, 'danger')
      ])
    ]);
  }

  function tabBody() {
    switch (ui.tab) {
      case 'admin': return adminTab();
         case 'friends': return friendsTab();
      case 'requests': return requestsTab();
      case 'search': return searchTab();
      case 'challenges': return challengesTab();
      case 'tribe': return tribeTab();
      case 'chat': return chatTab();
      case 'groups': return groupsTab();
      case 'settings': return settingsTab();
      default: return profileTab();
    }
  }

  /* ---------- Panel shell ---------- */
  function render() {
    if (!ui.root) return;
    var c = ui.root.querySelector('.asx-content');
    var net = ui.root.querySelector('.asx-net');
    net.textContent = navigator.onLine === false ? t('offBadge') : t('online');
    c.textContent = '';
    if (ui.banner) c.appendChild(el('div', { class: 'asx-note', text: ui.banner }));
    if (!enabled()) c.appendChild(el('p', { class: 'asx-note', text: t('disabled') }));
    else if (!session()) c.appendChild(signedOut());
    else if (!ui.me && ui.banner === t('loading')) c.appendChild(el('p', { class: 'asx-muted', text: t('loading') }));
    else if (!ui.me) c.appendChild(btn(t('retry'), function () { openPanel(); }, 'gold'));
    else { c.appendChild(tabsBar()); c.appendChild(tabBody()); }
  }
  function build() {
    var css = document.createElement('style');
    css.textContent = CSS;
    document.head.appendChild(css);
    ui.root = el('div', { class: 'asx-overlay', hidden: true, on: { click: function (e) { if (e.target === ui.root) closePanel(); } } }, [
      el('div', { class: 'asx-sheet' }, [
        el('div', { class: 'asx-head' }, [
          el('strong', { text: t('title') }),
          el('span', { class: 'asx-net' }),
          el('button', { class: 'asx-x', text: '×', title: t('close'), on: { click: closePanel } })
        ]),
        el('div', { class: 'asx-content' })
      ])
    ]);
    document.body.appendChild(ui.root);
  }
  function openPanel(tab) {
    if (tab) { ui.tab = tab; ui.chView = 'list'; ui.result = null; }
    if (!ui.root) build();
    ui.root.querySelector('.asx-sheet').setAttribute('dir', lang() ? 'ltr' : 'rtl');
    ui.root.hidden = false;
    ui.banner = '';
    if (!enabled() || !session()) { ui.me = null; render(); return; }
    ui.banner = t('loading');
    render();
    flush().then(loadAll).catch(function (e) { ui.banner = errText(e); }).then(function () {
      if (ui.banner === t('loading')) ui.banner = '';
      render();
    });
  }
  function closePanel() { if (ui.root) ui.root.hidden = true; }

  // Data for the APEX SOCIAL home page (signed out returns only the flag).
  function home() {
    if (!enabled() || !session()) return Promise.resolve({ signedIn: false });
    return flush().then(loadAll).catch(function () {}).then(function () {
      return rpc('get_weekly_league', { p_days: 7 }).catch(function () { return []; }).then(function (lg) {
        return {
          signedIn: true, me: ui.me, stats: ui.stats, tribe: ui.tribe,
          chList: ui.chList, badges: ui.badges, friends: ui.friends, league: lg || []
        };
      });
    });
  }

  window.addEventListener('online', function () {
    flush().then(function (n) {
      if (ui.root && !ui.root.hidden && session()) return loadAll().then(function () { if (n) ui.banner = t('saved'); }).catch(function () {}).then(render);
      render();
    });
  });
  window.addEventListener('offline', function () { render(); });

  handleReturn();

  var api = {
    friends: function () { return rpc('list_friends'); },
    requests: function () { return rpc('list_requests'); },
    search: function (q) { return rpc('search_users', { p_query: q }); },
    addFriend: function (id) { return act('send_friend_request', { p_user: id }); },
    respond: function (fid, ok) { return act('respond_request', { p_friendship: fid, p_accept: ok }); },
    cancel: function (fid) { return act('cancel_request', { p_friendship: fid }); },
    remove: function (id) { return act('remove_friend', { p_user: id }); },
    notifications: function () { return rpc('list_notifications', { p_limit: 40 }); },
    readAll: function () { return rpc('mark_notifications_read'); },
    invites: function () {
      return Promise.all([rpc('list_my_challenges'), rpc('list_my_tribe_invites')]).then(function (r) {
        return { challenges: (r[0] || []).filter(function (c) { return c.my_status === 'invited'; }), tribes: r[1] || [] };
      });
    },
    acceptChallenge: function (id) { return rpc('accept_invite', { p_challenge: id }); },
    declineChallenge: function (id) { return rpc('decline_invite', { p_challenge: id }); },
    acceptTribe: function (id) { return rpc('respond_tribe_invite', { p_tribe: id, p_accept: true }); },
    declineTribe: function (id) { return rpc('respond_tribe_invite', { p_tribe: id, p_accept: false }); },
    openChat: function (peer) { openPanel('chat'); return openDm(peer); },
    askFriend: function (id) {
      ui.preset = { kind: 'duel', friend: id || null };
      ui.chView = 'create';
      openPanel('challenges');
    },
    league: function (days) { return rpc('get_weekly_league', { p_days: days }); },
    reportUser: function (id, reason) { return rpc('report_user', { p_user: id, p_reason: reason }); },
    tribeRanking: function (days) { return rpc('tribe_ranking', { p_days: days }); },
    improvement: function (subject) { return rpc('get_improvement_board', { p_subject: subject || null }); }
  };
  window.ApexSocial = { openPanel: openPanel, closePanel: closePanel, signIn: signIn, signOut: signOut, home: home, api: api };
  // Internals only in explicit tests/local preview; production page scripts get no RPC/session surface.
  if (window.__APEX_TEST__ === true || /^(localhost|127\.0\.0\.1|apex\.test)$/.test((window.location && window.location.hostname) || '')) window.ApexSocial._test = {
    http: http, rpc: rpc, act: act, flush: flush, enqueue: enqueue, readQueue: readQueue, writeQueue: writeQueue,
    errText: errText, fresh: fresh, session: session, saveSession: saveSession, store: store, uid: uid,
    validateMsg: validateMsg, validateAvatarMeta: validateAvatarMeta, isMuted: isMuted, toggleMute: toggleMute,
    newCid: newCid, dedupeKey: dedupeKey, sendMsg: sendMsg, deleteAccount: deleteAccount, ui: ui,
    el: el, avatarEl: avatarEl, safeSocialUrl: safeSocialUrl, safeSocialSrcset: safeSocialSrcset, safeSupabaseUrl: safeSupabaseUrl, requireSocialApproval: requireSocialApproval, adminAct: adminAct,
    QUEUED: QUEUED, MAX_MSG: MAX_MSG, ERR: ERR
  };
})();
