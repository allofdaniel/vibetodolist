const en = {
  // Common
  appName: 'vibetodolist',
  email: 'Email',
  password: 'Password',
  name: 'Name',

  // Login
  login: 'Login',
  loggingIn: 'Logging in...',
  loginFailed: 'Login failed',
  noAccount: "Don't have an account?",
  register: 'Sign up',

  // Register
  registering: 'Signing up...',
  registerSubmit: 'Sign up',
  registerFailed: 'Registration failed',
  hasAccount: 'Already have an account?',
  emailValid: '✓ Valid email format',
  emailInvalid: '✗ Invalid email format',
  pwLenValid: '✓ At least 8 characters',
  pwLenInvalid: '✗ At least 8 characters required',
  pwCharValid: '✓ Contains letters and numbers',
  pwCharInvalid: '✗ Must contain both letters and numbers',
  nameRequired: '✗ Name is required',

  // Todo
  logout: 'Logout',
  userSuffix: '',
  todoTitlePlaceholder: 'Todo title',
  todoDescPlaceholder: 'Description (optional)',
  add: 'Add',
  addFailed: 'Failed to add',
  tabPending: 'Pending',
  tabCompleted: 'Done',
  loading: 'Loading...',
  emptyPending: 'No pending todos.',
  emptyCompleted: 'No completed todos.',
  edit: 'Edit',
  delete: 'Delete',
  save: 'Save',
  cancel: 'Cancel',
  titleRequired: 'Title is required',
  editFailed: 'Failed to update',
  confirmDelete: 'Are you sure you want to delete?',
  overdue: 'Overdue',
} as const;

export default en;
