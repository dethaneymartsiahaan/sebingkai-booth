import { queryOptions } from '@tanstack/react-query';
import { BOOTH_TEMPLATES } from './templatesData';
import { readSessionTemplates } from './sessionTemplates';
export const templatesQuery = queryOptions({
  queryKey: ['templates'],
  queryFn: async () => [...BOOTH_TEMPLATES, ...readSessionTemplates()],
  staleTime: 0,
});
