import { StyleSheet, Text, View } from "react-native"
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@ui-sdk/react-native/accordion"
import { Checkbox, CheckboxIndicator } from "@ui-sdk/react-native/checkbox"
import {
  Field,
  FieldControl,
  FieldDescription,
  FieldLabel,
} from "@ui-sdk/react-native/field"
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
} from "@ui-sdk/react-native/number-input"
import {
  OTPInput,
  OTPInputGroup,
  OTPInputSlot,
} from "@ui-sdk/react-native/otp-input"
import { Switch, SwitchThumb } from "@ui-sdk/react-native/switch"
import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/react-native/tabs"
import { logger } from "./log"
import { theme } from "./theme"

function Controls() {
  return (
    <>
      <View style={theme.row}>
        <Switch
          aria-label="Wi-Fi"
          testID="wifi"
          onCheckedChange={logger("wifi")}
          style={(state) => [styles.track, state.checked && styles.on]}
        >
          <SwitchThumb
            style={(state) => [styles.thumb, state.checked && styles.thumbOn]}
          />
        </Switch>
        <Checkbox
          aria-label="Terms"
          testID="terms"
          onCheckedChange={logger("terms")}
          style={styles.box}
        >
          <CheckboxIndicator>
            <Text>✓</Text>
          </CheckboxIndicator>
        </Checkbox>
      </View>

      <Field>
        <FieldLabel style={theme.text}>Name</FieldLabel>
        <FieldControl
          testID="name"
          onValueChange={logger("name")}
          style={theme.field}
        />
        <FieldDescription>As on your passport</FieldDescription>
      </Field>

      <NumberInput
        defaultValue={2}
        min={0}
        max={10}
        onValueChange={logger("guests")}
      >
        <NumberInputGroup style={theme.row}>
          <NumberInputDecrement testID="less" style={theme.button}>
            <Text style={theme.buttonText}>−</Text>
          </NumberInputDecrement>
          <NumberInputControl
            aria-label="Guests"
            testID="guests"
            style={[theme.field, styles.number]}
          />
          <NumberInputIncrement testID="more" style={theme.button}>
            <Text style={theme.buttonText}>+</Text>
          </NumberInputIncrement>
        </NumberInputGroup>
      </NumberInput>

      <OTPInput
        aria-label="Code"
        testID="code"
        maxLength={4}
        onValueCommit={logger("code")}
      >
        <OTPInputGroup style={theme.row}>
          {[0, 1, 2, 3].map((index) => (
            <OTPInputSlot
              key={index}
              index={index}
              style={[theme.field, styles.slot]}
            />
          ))}
        </OTPInputGroup>
      </OTPInput>

      <Tabs defaultValue="all" onValueChange={logger("tab")}>
        <TabsList style={theme.row}>
          {["all", "open", "done"].map((value) => (
            <TabsTab
              key={value}
              value={value}
              style={(state) => [theme.item, state.selected && theme.selected]}
            >
              <Text>{value}</Text>
            </TabsTab>
          ))}
        </TabsList>
        {["all", "open", "done"].map((value) => (
          <TabsPanel key={value} value={value} style={theme.panel}>
            <Text>Panel {value}</Text>
          </TabsPanel>
        ))}
      </Tabs>

      <Accordion onValueChange={logger("accordion")}>
        {["Shipping", "Returns"].map((value) => (
          <AccordionItem key={value} value={value}>
            <AccordionHeader>
              <AccordionTrigger style={theme.item}>
                <Text style={theme.text}>{value}</Text>
              </AccordionTrigger>
            </AccordionHeader>
            <AccordionPanel style={theme.panel}>
              <Text>About {value.toLowerCase()}</Text>
            </AccordionPanel>
          </AccordionItem>
        ))}
      </Accordion>
    </>
  )
}

const styles = StyleSheet.create({
  box: {
    alignItems: "center",
    borderRadius: 6,
    borderWidth: 1,
    height: 28,
    justifyContent: "center",
    width: 28,
  },
  number: { textAlign: "center", width: 80 },
  on: { backgroundColor: "#18181b" },
  slot: { width: 48 },
  thumb: {
    backgroundColor: "#fff",
    borderRadius: 12,
    height: 24,
    width: 24,
  },
  thumbOn: { marginStart: 20 },
  track: {
    backgroundColor: "#d4d4d8",
    borderRadius: 14,
    height: 28,
    padding: 2,
    width: 48,
  },
})

export { Controls }
