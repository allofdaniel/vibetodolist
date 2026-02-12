const ko = {
  // 공통
  appName: 'vibetodolist',
  email: '이메일',
  password: '비밀번호',
  name: '이름',

  // 로그인
  login: '로그인',
  loggingIn: '로그인 중...',
  loginFailed: '로그인에 실패했습니다',
  noAccount: '계정이 없으신가요?',
  register: '회원가입',

  // 회원가입
  registering: '가입 중...',
  registerSubmit: '가입하기',
  registerFailed: '회원가입에 실패했습니다',
  hasAccount: '이미 계정이 있나요?',
  emailValid: '✓ 유효한 이메일 형식',
  emailInvalid: '✗ 유효한 이메일 형식이 아닙니다',
  pwLenValid: '✓ 8자 이상',
  pwLenInvalid: '✗ 8자 이상 필요',
  pwCharValid: '✓ 영문+숫자 포함',
  pwCharInvalid: '✗ 영문+숫자 모두 포함 필요',
  nameRequired: '✗ 이름을 입력해주세요',

  // Todo
  logout: '로그아웃',
  userSuffix: '님',
  todoTitlePlaceholder: '할일 제목',
  todoDescPlaceholder: '설명 (선택)',
  add: '추가',
  addFailed: '추가에 실패했습니다',
  tabPending: '예정',
  tabCompleted: '완료',
  loading: '로딩 중...',
  emptyPending: '예정된 할일이 없습니다.',
  emptyCompleted: '완료된 할일이 없습니다.',
  edit: '수정',
  delete: '삭제',
  save: '저장',
  cancel: '취소',
  titleRequired: '제목을 입력해주세요',
  editFailed: '수정에 실패했습니다',
  confirmDelete: '정말 삭제하시겠습니까?',
  overdue: '기한초과',
} as const;

export default ko;
