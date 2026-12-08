/** Accept either a JSON string or an already-parsed typed-data object. */
export const getTypedDataMessage = (message: string | object) =>
  typeof message === 'string' ? JSON.parse(message) : message;
