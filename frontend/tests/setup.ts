import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Vitest globals are off, so Testing Library can't register its automatic cleanup: unmount each
// test's page here, or later tests would find elements left over from earlier ones.
afterEach(() => cleanup())
