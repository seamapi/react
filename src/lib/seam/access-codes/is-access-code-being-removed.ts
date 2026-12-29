import type { AccessCode } from '@seamapi/types/connect'

export const isAccessCodeBeingRemoved = (
  accessCode: Pick<Partial<AccessCode>, 'pending_mutations'>
): boolean =>
  accessCode.pending_mutations?.some(
    ({ mutation_code: mutationCode }) => mutationCode === 'deleting'
  ) ?? false
