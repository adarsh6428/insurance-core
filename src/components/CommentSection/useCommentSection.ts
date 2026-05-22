import { useState } from 'react'

import { useAuthStore } from '@/store/authStore'
import type { ISaveCommentPayload } from '@/types'
import { convertFileToBase64 } from '@/utils/convertFileToBase64'
import { toast } from '@/utils/toast'

import { useGetComments, useSaveComment } from './commentServices'

export interface UseCommentSectionParams {
    /** Filter parameters for fetching comments (e.g., quotationid, proposalid) */
    filterParam: Record<string, string | undefined>
}

export const useCommentSection = ({ filterParam }: UseCommentSectionParams) => {
    const [commentText, setCommentText] = useState<string>('')
    const [commentAttachment, setCommentAttachment] = useState<File | null>(
        null
    )
    const { user } = useAuthStore()
    const userId = user?.id ?? ''

    const { data, isLoading, isError, error } = useGetComments(filterParam)
    const saveCommentMutation = useSaveComment()

    const formatTime = (dateString: string) => {
        const date = new Date(dateString)
        return date.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
        })
    }

    const formatDate = (dateString: string) => {
        const date = new Date(dateString)
        const today = new Date()
        const yesterday = new Date(today)
        yesterday.setDate(yesterday.getDate() - 1)

        if (date.toDateString() === today.toDateString()) {
            return 'Today'
        } else if (date.toDateString() === yesterday.toDateString()) {
            return 'Yesterday'
        } else {
            return date.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
            })
        }
    }

    const getFileType = (filename: string) => {
        const extension = filename.split('.').pop()?.toLowerCase()
        const imageExtensions = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg']
        return imageExtensions.includes(extension || '') ? 'image' : 'file'
    }

    const handleSaveComment = async () => {
        if (!commentText.trim() && !commentAttachment) {
            toast.error('Any one field is required.')
            return
        }

        const payload: ISaveCommentPayload = {
            comments: commentText,
            filterparam: filterParam,
            createdby: userId,
        }

        // Only add lstdocument if there's an attachment
        if (commentAttachment) {
            const base64File = await convertFileToBase64(commentAttachment)

            payload.lstdocument = [
                {
                    docfile: base64File,
                    docname: commentAttachment.name,
                    contentyype: commentAttachment.type,
                },
            ]
        }

        saveCommentMutation.mutate(payload, {
            onSuccess: () => {
                setCommentText('')
                setCommentAttachment(null)
            },
        })
    }

    const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleSaveComment()
        }
    }

    return {
        data,
        error,
        isError,
        isLoading,
        commentText,
        commentAttachment,
        formatDate,
        formatTime,
        getFileType,
        setCommentText,
        handleKeyPress,
        handleSaveComment,
        setCommentAttachment,
        userId, // Expose userId to check if comment belongs to current user
    }
}
