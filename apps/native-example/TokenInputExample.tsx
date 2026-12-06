import * as React from "react"
import { StyleSheet, Text, TextInput, View } from "react-native"
import { Button, announceNative } from "@ui-sdk/react-native"

const people = [
  { value: "hollis", label: "Hollis Grant" },
  { value: "ines", label: "Inès Moreau" },
  { value: "kofi", label: "Kofi Mensah" },
  { value: "wren", label: "Wren Takahashi" },
  { value: "tomasz", label: "Tomasz Wójcik" },
]

type Mention = { id: number; type: "mention"; value: string; label: string }

function TokenInputExample() {
  const [segments, setSegments] = React.useState<(string | Mention)[]>([])
  const [draft, setDraft] = React.useState("")
  const [sent, setSent] = React.useState("")
  const nextId = React.useRef(0)
  const editor = React.useRef<TextInput>(null)
  const match = /(?:^|\s)@([^\s@]*)$/.exec(draft)
  const query = match?.[1].toLocaleLowerCase()
  const suggestions =
    query === undefined
      ? []
      : people.filter((person) =>
          person.label.toLocaleLowerCase().includes(query)
        )
  const hasContent =
    segments.some((segment) => typeof segment !== "string" || segment.trim()) ||
    !!draft.trim()

  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.heading}>
        Mention someone
      </Text>
      <Text style={styles.help}>
        Type @ to choose a person. Mentions stay together as tokens.
      </Text>
      <View style={styles.composer}>
        <View style={styles.tokens}>
          {segments.map((segment, index) =>
            typeof segment === "string" ? (
              <Text key={`text-${index}`} selectable style={styles.text}>
                {segment}
              </Text>
            ) : (
              <View key={segment.id} style={styles.token}>
                <Text style={styles.tokenText}>@{segment.label}</Text>
                <Button
                  accessibilityLabel={`Remove mention ${segment.label}`}
                  accessibilityHint="Removes this person from the message"
                  style={styles.remove}
                  onPress={() => {
                    setSegments((current) =>
                      current.filter(
                        (entry) =>
                          typeof entry === "string" || entry.id !== segment.id
                      )
                    )
                    announceNative(`Removed ${segment.label}`)
                    editor.current?.focus()
                  }}
                >
                  <Text accessible={false} style={styles.tokenText}>
                    ×
                  </Text>
                </Button>
              </View>
            )
          )}
        </View>
        <TextInput
          ref={editor}
          accessibilityLabel="Message"
          accessibilityHint="Type at sign to show mention suggestions below"
          placeholder="Type @ to mention someone…"
          multiline
          value={draft}
          onChangeText={setDraft}
          style={styles.editor}
        />
      </View>
      {query !== undefined ? (
        <View style={styles.suggestions}>
          <Text accessibilityRole="header" style={styles.help}>
            Mention suggestions
          </Text>
          {suggestions.length === 0 ? (
            <Text accessibilityLiveRegion="polite" style={styles.help}>
              No matching people
            </Text>
          ) : (
            suggestions.map((person) => (
              <Button
                key={person.value}
                accessibilityLabel={`Mention ${person.label}`}
                style={styles.suggestion}
                onPress={() => {
                  const start = draft.lastIndexOf("@")
                  const before = draft.slice(0, start)
                  const token: Mention = {
                    ...person,
                    type: "mention",
                    id: ++nextId.current,
                  }
                  setSegments((current) => [
                    ...current,
                    ...(before ? [before] : []),
                    token,
                  ])
                  setDraft(" ")
                  announceNative(`Added ${person.label}`)
                  editor.current?.focus()
                }}
              >
                <Text style={styles.text}>{person.label}</Text>
              </Button>
            ))
          )}
        </View>
      ) : null}
      <View style={styles.actions}>
        <Button
          accessibilityLabel="Clear message"
          disabled={!hasContent}
          style={styles.secondary}
          onPress={() => {
            setSegments([])
            setDraft("")
            editor.current?.focus()
            announceNative("Message cleared")
          }}
        >
          <Text style={styles.text}>Clear</Text>
        </Button>
        <Button
          accessibilityLabel="Send message"
          disabled={!hasContent}
          style={[styles.send, !hasContent ? styles.disabled : undefined]}
          onPress={() => {
            const value = [...segments, ...(draft ? [draft] : [])]
            setSent(
              JSON.stringify(
                value.map((segment) =>
                  typeof segment === "string"
                    ? segment
                    : {
                        type: segment.type,
                        value: segment.value,
                        label: segment.label,
                      }
                ),
                null,
                2
              )
            )
            setSegments([])
            setDraft("")
            announceNative("Message sent")
          }}
        >
          <Text style={styles.sendText}>Send</Text>
        </Button>
      </View>
      {sent ? (
        <View>
          <Text accessibilityRole="header" style={styles.heading}>
            Last sent value
          </Text>
          <Text selectable style={styles.output}>
            {sent}
          </Text>
        </View>
      ) : null}
      <Text style={styles.help}>
        Native adaptation: committed text and mention chips appear before the
        active text field. Clear restarts the message; inline rich-text editing
        and shared undo are not implemented.
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  section: {
    gap: 16,
    borderTopWidth: 1,
    borderColor: "#cbd3ca",
    paddingTop: 20,
  },
  heading: { fontSize: 21, fontWeight: "600", color: "#15261e" },
  help: { fontSize: 15, lineHeight: 23, color: "#4d5c53" },
  composer: {
    borderWidth: 1,
    borderColor: "#657c6b",
    borderRadius: 8,
    padding: 12,
  },
  tokens: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
  },
  token: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#dcebdd",
    borderRadius: 8,
    paddingStart: 12,
    flexShrink: 1,
  },
  tokenText: { fontSize: 16, color: "#234d38", flexShrink: 1 },
  remove: {
    minWidth: 48,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  text: { fontSize: 17, color: "#15261e" },
  editor: {
    minHeight: 80,
    fontSize: 17,
    color: "#15261e",
    textAlignVertical: "top",
    paddingVertical: 12,
  },
  suggestions: { gap: 4 },
  suggestion: {
    minHeight: 48,
    justifyContent: "center",
    padding: 12,
    borderBottomWidth: 1,
    borderColor: "#cbd3ca",
  },
  actions: { flexDirection: "row", gap: 12 },
  secondary: {
    minHeight: 48,
    padding: 12,
    borderWidth: 1,
    borderColor: "#657c6b",
    borderRadius: 8,
  },
  send: {
    minHeight: 48,
    padding: 12,
    backgroundColor: "#234d38",
    borderRadius: 8,
    minWidth: 80,
    alignItems: "center",
  },
  disabled: { opacity: 0.5 },
  sendText: { fontSize: 17, color: "#ffffff", fontWeight: "600" },
  output: { fontSize: 14, lineHeight: 21, color: "#15261e", marginTop: 12 },
})

export { TokenInputExample }
