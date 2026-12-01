import { useCallback, useState } from 'react';
import type { ZodType } from 'zod';
import { ApiError } from './api';

/** Tiny form helper: shared Zod schema validates before the API is called;
 *  field errors returned by the server are shown on the same fields. */
export function useZodForm<T extends Record<string, unknown>>(schema: ZodType<unknown>, initial: T) {
  const [values, setValues] = useState<T>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = useCallback(
    <K extends keyof T>(key: K, value: T[K]) => {
      setValues((v) => ({ ...v, [key]: value }));
      setErrors((e) => {
        if (!e[key as string]) return e;
        const { [key as string]: _drop, ...rest } = e;
        return rest;
      });
    },
    [],
  );

  /** Returns parsed data, or null after showing field errors. */
  const validate = useCallback(() => {
    const r = schema.safeParse(values);
    if (r.success) {
      setErrors({});
      return r.data;
    }
    const next: Record<string, string> = {};
    for (const issue of r.error.issues) {
      const k = issue.path.join('.');
      if (!next[k]) next[k] = issue.message;
    }
    setErrors(next);
    return null;
  }, [schema, values]);

  const applyServerErrors = useCallback((err: unknown) => {
    if (err instanceof ApiError && err.failure.fields) setErrors(err.failure.fields);
  }, []);

  const bind = useCallback(
    (key: keyof T & string) => ({
      name: key,
      value: (values[key] ?? '') as string,
      error: errors[key],
      onChange: (e: { target: { value: string } }) => set(key, e.target.value as T[typeof key]),
    }),
    [values, errors, set],
  );

  return { values, errors, set, validate, applyServerErrors, bind, setValues };
}
