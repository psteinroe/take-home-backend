import { Context } from 'hono';

export const ok = (c: Context, data: any) => {
  return c.json({
    data: data || null,
    message: 'Request was successful'
  }, 200);
}

export const accepted = (c: Context, data: any) => {
  return c.json(data || null, 202);
};

export const badRequest = (c: Context, message: string) => {
  return c.json({
    data: null,
    message: message || 'Bad Request'
  }, 400);
}

export const notFound = (c: Context, message: string) => {
  return c.json({
    success: false,
    data: null,
    message: message || 'Resource Not Found'
  }, 404);
}

export const internalServerError = (c: Context, message: string) => {
  return c.json({
    success: false,
    data: null,
    message: message || 'Internal Server Error'
  }, 500);
}

export const generalError = (c: Context, message: string) => {
  return c.json({
    success: false,
    data: null,
    message: message || 'An unexpected Error has occurred'
  }, 500);
}