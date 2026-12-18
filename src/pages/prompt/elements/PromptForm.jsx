/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components']
 * INFO: Prompt form: the key, the text, the variables and the global keys plate.
 */
import PropTypes from 'prop-types'
import * as React from 'react'
import { useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Formik } from 'formik'
import * as Yup from 'yup'
import { Box, Button, List, ListItem, Stack, TextField, Typography } from '@mui/material'

import { SaveButton } from '../../components/buttons'
import { DeleteDialog } from '../../components/dialogs'
import { ErrorAlert, SuccessAlert } from '../../components/alerts'
import { GlobalKeysPlate } from '../../components/prompt'
import { AppNav, AppUtils } from '../../../utils'
import { AppRoutes } from '../../../constants'
import { PromptsMethod, UiMethod, useFormState } from '../../../core'

export function PromptForm(props) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const formikRef = React.useRef(null)
  const { formState } = useFormState()
  const isEdit = Boolean(props.isEdit)
  // the app-owned kinds share the protections: the key and the kind
  // are the app's, only the text is editable
  const isApp = props.kind === 'global' || props.kind === 'system'
  const [openDelete, setOpenDelete] = React.useState(false)
  const [resetDone, setResetDone] = React.useState(false)

  // the reset drops the stored override: `null` brings the embedded
  // default back, the form refills from it on the block event
  const onReset = () => {
    PromptsMethod.savePrompt({
      id: props.id,
      key: props.keyName,
      text: null,
      kind: props.kind,
      position: 0,
    })
      .then(() => setResetDone(true))
      .catch(error => UiMethod.showErrorMessage(String(error)))
  }

  React.useEffect(() => {
    if (formState) {
      formikRef.current?.setStatus({ saved: true })
      UiMethod.clearFormState()
    }
  }, [])

  // the stored app text may be absent (`null`): the form edits
  // from the embedded default; an empty stored text stays empty
  const initial = props.text ?? (isEdit && isApp ? (props.defaultText ?? '') : '')

  return (
    <Formik
      innerRef={formikRef}
      enableReinitialize
      initialValues={{
        key: props.keyName ?? '',
        text: initial,
      }}
      validationSchema={Yup.object().shape({
        key: isApp
          ? Yup.string()
          : Yup.string()
              .trim()
              .required(t('prompt.t_validation_required'))
              .matches(/^[a-z0-9_]+$/, t('prompt.t_validation_key')),
        text: isApp
          ? Yup.string()
          : Yup.string().trim().required(t('prompt.t_validation_required')),
      })}
      onSubmit={async (values, { setErrors, setSubmitting, setStatus }) => {
        await AppUtils.submitForm(t, { setErrors, setSubmitting, setStatus }, async () => {
          const saved = await PromptsMethod.savePrompt({
            id: props.id || null,
            key: values.key,
            text: values.text,
            kind: props.kind ?? 'custom',
            position: 0,
          })
          // the fresh insert opens its edit page; the plate meets it there
          if (!isEdit && saved) {
            UiMethod.setFormState(saved)
            AppNav.openWithReplace(navigate, AppRoutes.prompt(saved.id))
          }
          return saved
        })
      }}
    >
      {({
        errors,
        touched,
        values,
        isSubmitting,
        handleBlur,
        handleChange,
        handleSubmit,
        setErrors,
        status,
        setStatus,
      }) => {
        return (
          <Box component={'form'} noValidate onSubmit={handleSubmit}>
            <DeleteDialog
              open={openDelete}
              title={t('prompt.t_delete_title')}
              text={t('prompt.t_delete_text')}
              onCancel={() => setOpenDelete(false)}
              onConfirm={() => {
                PromptsMethod.deletePrompt(props.id)
                  .then(() => AppNav.back(navigate))
                  .catch(error => {
                    setOpenDelete(false)
                    setErrors({ submit: AppUtils.backendMessage(t, error) })
                  })
              }}
            />
            <SuccessAlert
              open={Boolean(status?.saved) || resetDone}
              text={resetDone ? t('prompt.t_reset_done') : t('prompt.t_saved')}
              onClose={() => {
                setStatus(undefined)
                setResetDone(false)
              }}
            />
            <ErrorAlert
              open={Boolean(errors.submit)}
              text={errors.submit ?? ''}
              onClose={() => setErrors({ submit: null })}
            />
            <Stack spacing={2}>
              <TextField
                fullWidth
                required={!isApp}
                label={t('prompt.t_key')}
                name={'key'}
                variant={'filled'}
                value={values.key}
                helperText={touched.key && errors.key ? errors.key : ''}
                error={Boolean(touched.key && errors.key)}
                disabled={isSubmitting || isApp}
                onBlur={handleBlur}
                onChange={handleChange}
                slotProps={{
                  htmlInput: {
                    autoComplete: 'off',
                    autoCapitalize: 'none',
                    autoCorrect: 'off',
                    spellCheck: false,
                    sx: { fontFamily: 'monospace' },
                  },
                }}
              />
              <GlobalKeysPlate
                stableOnly={props.kind === 'global'}
                exclude={props.variables.map(variable => variable.name)}
              />
              {isApp && props.variables.length > 0 && (
                <Stack spacing={0.5}>
                  <Typography variant={'body2'} color={'text.secondary'}>
                    {t('prompt.t_variables')}
                  </Typography>
                  <List dense disablePadding>
                    {props.variables.map(variable => (
                      <ListItem key={variable.name} disableGutters sx={{ py: 0.25 }}>
                        <Box
                          component={'span'}
                          sx={{ fontFamily: 'monospace', marginRight: 1, color: 'text.primary' }}
                        >
                          {`{${variable.name}}`}
                        </Box>
                        <Typography variant={'body2'} color={'text.secondary'}>
                          {t(variable.description)}
                        </Typography>
                      </ListItem>
                    ))}
                  </List>
                </Stack>
              )}
              <TextField
                fullWidth
                required={!isApp}
                multiline
                minRows={8}
                label={t('prompt.t_text')}
                name={'text'}
                variant={'filled'}
                value={values.text}
                helperText={touched.text && errors.text ? errors.text : ''}
                error={Boolean(touched.text && errors.text)}
                disabled={isSubmitting}
                onBlur={handleBlur}
                onChange={handleChange}
              />
              <Stack direction={'row'} spacing={2}>
                {isEdit && !isApp && (
                  <Button variant={'outlined'} color={'error'} onClick={() => setOpenDelete(true)}>
                    {t('prompt.t_delete')}
                  </Button>
                )}
                {isEdit && isApp && props.text != null && (
                  <Button variant={'outlined'} onClick={onReset}>
                    {t('prompt.t_reset')}
                  </Button>
                )}
                <Box sx={{ flexGrow: 1 }} />
                <SaveButton isSubmitting={isSubmitting} />
              </Stack>
            </Stack>
          </Box>
        )
      }}
    </Formik>
  )
}

PromptForm.propTypes = {
  isEdit: PropTypes.bool,
  id: PropTypes.number,
  keyName: PropTypes.string,
  text: PropTypes.string,
  kind: PropTypes.string,
  variables: PropTypes.arrayOf(
    PropTypes.shape({
      name: PropTypes.string.isRequired,
      description: PropTypes.string.isRequired,
    })
  ),
  defaultText: PropTypes.string,
}
