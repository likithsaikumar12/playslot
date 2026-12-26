export const getErrorMessage = (error) => {

  if (!error.response) {
    return 'Unable to connect to the server. Please try again.'
  }

  const data = error.response.data

  if (data?.message) {
    return data.message
  }

  switch (error.response.status) {

    case 400:
      return 'Please check your entered details.'

    case 401:
      return 'Invalid credentials or session expired.'

    case 403:
      return 'You do not have permission to perform this action.'

    case 404:
      return 'Requested information was not found.'

    case 409:
      return 'This request conflicts with existing information.'

    case 500:
      return 'Something went wrong. Please try again later.'

    default:
      return 'Unable to complete your request.'
  }
}