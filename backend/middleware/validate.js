import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';

export const validate = (schemas) => (req, _res, next) => {
  try {
    if (schemas.params) {
      const parsed = schemas.params.safeParse(req.params);
      if (!parsed.success) {
        return next(
          new ApiError(
            400,
            parsed.error.issues[0]?.message || 'Invalid URL parameters.',
            parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
          )
        );
      }
      req.params = parsed.data;
    }

    if (schemas.query) {
      const parsed = schemas.query.safeParse(req.query);
      if (!parsed.success) {
        return next(
          new ApiError(
            400,
            parsed.error.issues[0]?.message || 'Invalid query parameters.',
            parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
          )
        );
      }
      req.validatedQuery = parsed.data;
    }

    if (schemas.body) {
      const parsed = schemas.body.safeParse(req.body);
      if (!parsed.success) {
        return next(
          new ApiError(
            400,
            parsed.error.issues[0]?.message || 'Invalid request data.',
            parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
          )
        );
      }
      req.body = parsed.data;
    }

    return next();
  } catch (err) {
    return next(err);
  }
};

export const validateObjectIdParam = (paramName = 'id') => (req, _res, next) => {
  const id = req.params[paramName];
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return next(new ApiError(400, `Invalid ${paramName} format.`));
  }
  return next();
};
