import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useState } from 'react'
import { useParams } from 'react-router'

import { useModuleTranslation } from '@lifeforge/localization'
import {
  Box,
  Button,
  Card,
  Flex,
  GoBackButton,
  Icon,
  ModalHeader,
  Ring,
  Stack,
  Text,
  WithQuery,
  surface,
  toast
} from '@lifeforge/ui'

import { forgeAPI } from '@/manifest'
import type { IdeaBoxFolder, IdeaBoxIdea } from '@/providers/IdeaBoxProvider'

interface MoveToFolderModalProps {
  data: {
    idea: IdeaBoxIdea
  }
  onClose: () => void
}

function MoveToFolderModal({
  data: { idea },
  onClose
}: MoveToFolderModalProps) {
  const { t } = useModuleTranslation()
  const queryClient = useQueryClient()

  const { id: containerId, '*': currentPath } = useParams<{
    id: string
    '*': string
  }>()

  const [modalPath, setModalPath] = useState<string>(currentPath || '')
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null)

  const foldersQuery = useQuery(
    forgeAPI.folders.list
      .input({
        container: containerId!,
        path: modalPath
      })
      .queryOptions({
        enabled: !!containerId
      })
  )

  const pathQuery = useQuery(
    forgeAPI.misc.getPath
      .input({
        container: containerId!,
        folder: modalPath.split('/').pop() || ''
      })
      .queryOptions({
        enabled: !!containerId && !!modalPath
      })
  )

  const moveToFolderMutation = useMutation(
    forgeAPI.ideas.moveTo
      .input({
        id: idea.id
      })
      .mutationOptions({
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: forgeAPI.ideas.key
          })
          queryClient.invalidateQueries({
            queryKey: forgeAPI.misc.search.key
          })
          toast.success('Idea moved successfully')
          onClose()
        },
        onError: error => {
          toast.error(`Failed to move idea: ${error.message}`)
        }
      })
  )

  const handleFolderClick = useCallback(
    (folder: IdeaBoxFolder) => {
      const newPath = modalPath ? `${modalPath}/${folder.id}` : folder.id

      setModalPath(newPath)
    },
    [modalPath]
  )

  const handleParentClick = useCallback(() => {
    const pathSegments = modalPath.split('/').filter(p => p)

    if (pathSegments.length > 0) {
      pathSegments.pop()
      setModalPath(pathSegments.join('/'))
    }
  }, [modalPath])

  const handleMoveToFolder = useCallback(
    (folderId: string) => {
      moveToFolderMutation.mutate({ target: folderId })
    },
    [moveToFolderMutation]
  )

  const isCurrentFolder = useCallback(
    (folderId: string) => {
      return idea.folder === folderId
    },
    [idea.folder]
  )

  return (
    <Stack gap="none" minWidth="50vw">
      <ModalHeader
        icon="tabler:folder-symlink"
        title="Move to folder"
        onClose={onClose}
      />
      {modalPath && <GoBackButton onClick={handleParentClick} />}
      <Flex align="center" gap="sm" mb="lg" mt="md" wrap="wrap">
        <Button
          gap="sm"
          p="none"
          variant="plain"
          onClick={() => setModalPath('')}
        >
          <Box bg={{ base: 'bg-200', dark: 'bg-700' }} p="xs" r="sm">
            <Icon
              color={{ base: 'bg-400', dark: 'bg-300' }}
              icon="tabler:folder-root"
            />
          </Box>
          <Text tracking="normal" weight={!modalPath ? 'semibold' : 'normal'}>
            Root
          </Text>
        </Button>
        <Icon color="muted" icon="tabler:chevron-right" />
        {pathQuery.data?.route?.map((folder, index) => (
          <Button
            key={index}
            gap="sm"
            p="none"
            variant="plain"
            onClick={() =>
              setModalPath(
                modalPath
                  .split('/')
                  .slice(0, index + 1)
                  .join('/')
              )
            }
          >
            <Flex align="center" gap="sm">
              <Box
                flexShrink="0"
                p="xs"
                r="sm"
                style={{
                  backgroundColor: folder.color + '20',
                  color: folder.color
                }}
              >
                <Icon icon={folder.icon} />
              </Box>
              <Text
                tracking="normal"
                weight={
                  index === pathQuery.data!.route!.length - 1
                    ? 'semibold'
                    : 'normal'
                }
              >
                {folder.name}
              </Text>
            </Flex>
            <Icon color="muted" icon="tabler:chevron-right" />
          </Button>
        ))}
      </Flex>
      <WithQuery query={foldersQuery}>
        {data =>
          data.length ? (
            <Stack gap="sm">
              {data.map(folder => {
                const selected = selectedFolderId === folder.id

                return (
                  <Ring
                    key={folder.id}
                    r="md"
                    ringColor={selected ? 'primary' : undefined}
                    ringOffsetWidth={selected ? '2px' : '0'}
                    ringWidth={selected ? '2px' : '0'}
                  >
                    <Card
                      isInteractive
                      align="center"
                      bg={surface.lightInteractive}
                      direction="row"
                      gap="md"
                      justify="between"
                      p="sm"
                      px="md"
                      r="md"
                      shadow={false}
                      width="100%"
                      onClick={() => setSelectedFolderId(folder.id)}
                    >
                      <Flex align="center" flex="1" gap="sm" minWidth="0">
                        <Box
                          flexShrink="0"
                          p="sm"
                          r="sm"
                          style={{
                            backgroundColor: folder.color + '20',
                            color: folder.color
                          }}
                        >
                          <Icon icon={folder.icon} />
                        </Box>
                        <Flex align="start" flex="1" minWidth="0">
                          <Box asChild flex="1" minWidth="0">
                            <Text truncate as="p">
                              {folder.name}
                            </Text>
                          </Box>
                          {isCurrentFolder(folder.id) && (
                            <Text
                              color="muted"
                              display="block"
                              ml="sm"
                              mt="xs"
                              size="sm"
                            >
                              (current)
                            </Text>
                          )}
                        </Flex>
                      </Flex>
                      <Button
                        variant="plain"
                        onClick={() => handleFolderClick(folder)}
                      >
                        <Icon icon="tabler:chevron-right" />
                      </Button>
                    </Card>
                  </Ring>
                )
              })}
            </Stack>
          ) : (
            <Text align="center" as="p" color="muted" my="md">
              {t('empty.folder.title')}
            </Text>
          )
        }
      </WithQuery>
      <Button
        disabled={moveToFolderMutation.isPending || !selectedFolderId}
        mt="lg"
        width="100%"
        onClick={() => handleMoveToFolder(selectedFolderId!)}
      >
        confirm
      </Button>
    </Stack>
  )
}

export default MoveToFolderModal
