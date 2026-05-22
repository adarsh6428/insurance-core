import { z } from 'zod'

export const addMedicalTestSchema = z.object({
    testCode: z.string().trim().min(1, 'Test Code is required'),
    testName: z.string().trim().min(1, 'Test Name is required'),
})

export type AddMedicalTestFormData = z.infer<typeof addMedicalTestSchema>

export const ADD_MEDICAL_TEST_DEFAULT_VALUES: AddMedicalTestFormData = {
    testCode: '',
    testName: '',
}
