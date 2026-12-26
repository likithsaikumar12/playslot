export const getDashboardPath = (role) => {
  switch (role) {
    case 'ADMIN':
      return '/admin/dashboard'

    case 'OWNER':
      return '/owner/dashboard'

    case 'PLAYER':
      return '/player/dashboard'

    default:
      return '/login'
  }
}