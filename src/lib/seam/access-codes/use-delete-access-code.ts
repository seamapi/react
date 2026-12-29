import type {
  AccessCodesDeleteParams,
  SeamHttpApiError,
} from '@seamapi/http/connect'
import { NullSeamClientError, useSeamClient } from '@seamapi/react-query'
import type { AccessCode } from '@seamapi/types/connect'
import {
  useMutation,
  type UseMutationResult,
  useQueryClient,
} from '@tanstack/react-query'

export type UseDeleteAccessCodeParams = never

export type UseDeleteAccessCodeData = undefined

export type UseDeleteAccessCodeMutationVariables = AccessCodesDeleteParams

export function useDeleteAccessCode(): UseMutationResult<
  UseDeleteAccessCodeData,
  SeamHttpApiError,
  UseDeleteAccessCodeMutationVariables
> {
  const { client } = useSeamClient()
  const queryClient = useQueryClient()

  return useMutation<
    UseDeleteAccessCodeData,
    SeamHttpApiError,
    UseDeleteAccessCodeMutationVariables
  >({
    mutationFn: async (variables) => {
      if (client === null) throw new NullSeamClientError()
      await client.accessCodes.delete(variables)
    },
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: [
          'access_codes',
          'get',
          { access_code_id: variables.access_code_id },
        ],
      })
      void queryClient.invalidateQueries({ queryKey: ['access_codes', 'list'] })

      queryClient.setQueryData<AccessCode | null>(
        ['access_codes', 'get', { access_code_id: variables.access_code_id }],
        (accessCode) => {
          if (accessCode == null) {
            return
          }

          return {
            ...accessCode,
            pending_mutations: [
              ...(accessCode.pending_mutations ?? []),
              {
                mutation_code: 'deleting',
                message:
                  'Seam is in the process of removing an access code from the device.',
                created_at: new Date().toISOString(),
                is_code_usable: true,
              },
            ],
          }
        }
      )
    },
  })
}
