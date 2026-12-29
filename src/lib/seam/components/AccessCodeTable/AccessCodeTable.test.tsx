import { afterEach, expect, test } from 'vitest'

import type { ApiTestContext } from 'fixtures/api.js'
import { cleanup, fireEvent, render, screen } from 'fixtures/react.js'
import { AccessCodeDetails } from 'lib/seam/components/AccessCodeDetails/AccessCodeDetails.js'

import { AccessCodeTable } from './AccessCodeTable.js'

afterEach(cleanup)

const removingMessage = 'This access code is currently being removed.'

const addAccessCode = (
  { database }: ApiTestContext,
  mutationCodes: string[]
): { accessCodeId: string; deviceId: string } => {
  const device = database.devices[0]
  if (device == null) throw new Error('Missing seeded device')
  const params = {
    device_id: device.device_id,
    workspace_id: device.workspace_id,
    name: 'Test Code',
    code: '1234',
    type: 'ongoing' as const,
    pending_mutations: mutationCodes.map((mutationCode) => ({
      mutation_code: mutationCode,
    })),
  }
  const accessCode = database.addAccessCode(params)
  return {
    accessCodeId: accessCode.access_code_id,
    deviceId: device.device_id,
  }
}

test<ApiTestContext>('AccessCodeTable grays out a code with a pending deleting mutation', async (ctx) => {
  const { deviceId } = addAccessCode(ctx, ['updating_name', 'deleting'])
  render(<AccessCodeTable deviceId={deviceId} />, ctx)
  const name = await screen.findByText('Test Code')
  expect(name.closest('.seam-grayed-out')).not.toBeNull()

  const row = name.closest('.seam-table-row')
  const menuButton = row?.querySelector('.seam-action-cell button')
  if (menuButton == null) throw new Error('Missing menu button')
  fireEvent.click(menuButton)
  await screen.findAllByText('View code details')
  expect(screen.queryByText('Edit code')).toBeNull()
  expect(screen.queryByText('Delete code')).toBeNull()
})

test<ApiTestContext>('AccessCodeTable does not gray out a code with other pending mutations', async (ctx) => {
  const { deviceId } = addAccessCode(ctx, ['creating'])
  render(<AccessCodeTable deviceId={deviceId} />, ctx)
  const name = await screen.findByText('Test Code')
  expect(name.closest('.seam-grayed-out')).toBeNull()
})

test<ApiTestContext>('AccessCodeDetails shows a code with a pending deleting mutation as being removed', async (ctx) => {
  const { accessCodeId } = addAccessCode(ctx, ['deleting'])
  render(<AccessCodeDetails accessCodeId={accessCodeId} />, ctx)
  await screen.findByText(removingMessage)
  expect(
    screen.getByRole<HTMLButtonElement>('button', { name: 'Delete code' })
      .disabled
  ).toBe(true)
})

test<ApiTestContext>('AccessCodeDetails shows a code as being removed after deleting it', async (ctx) => {
  const { accessCodeId } = addAccessCode(ctx, [])
  render(<AccessCodeDetails accessCodeId={accessCodeId} />, ctx)
  const button = await screen.findByRole('button', { name: 'Delete code' })
  expect(screen.queryByText(removingMessage)).toBeNull()
  fireEvent.click(button)
  await screen.findByText(removingMessage)
})
