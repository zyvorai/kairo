{{- define "kairo.name" -}}kairo{{- end -}}
{{- define "kairo.fullname" -}}{{ .Release.Name }}{{- end -}}
{{- define "kairo.sa" -}}{{- if .Values.serviceAccount.name -}}{{ .Values.serviceAccount.name }}{{- else -}}{{ include "kairo.fullname" . }}{{- end -}}{{- end -}}
{{- define "kairo.labels" -}}
app.kubernetes.io/name: {{ include "kairo.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end -}}

{{/* "true" when the Gateway API front door should render: gateway.enabled=true, or "auto" and the GatewayClass exists. */}}
{{- define "kairo.gatewayEnabled" -}}
{{- if eq (toString .Values.gateway.enabled) "true" -}}true
{{- else if eq (toString .Values.gateway.enabled) "auto" -}}{{- if .Capabilities.APIVersions.Has "gateway.networking.k8s.io/v1/GatewayClass" -}}{{- if lookup "gateway.networking.k8s.io/v1" "GatewayClass" "" .Values.gateway.className -}}true{{- end -}}{{- end -}}
{{- end -}}
{{- end -}}

{{/* Name of the Secret holding the console/API token. */}}
{{- define "kairo.authSecret" -}}
{{- if .Values.auth.existingSecret -}}{{ .Values.auth.existingSecret }}{{- else -}}{{ include "kairo.fullname" . }}-auth{{- end -}}
{{- end -}}
