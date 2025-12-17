# Receiptly - AI Coding Agent Instructions

**Project**: Receipt & Invoice Management Mobile App (Expo/React Native)  
**Stack**: TypeScript, React Native, Expo Router, Supabase, TailwindCSS-like theming

## Architecture Overview

### Core Data Model

- **Profiles**: Business info (name, tax_rate, currency, timezone, logo)
- **Items**: Inventory with pricing (price, cost_price, stock, low_stock_threshold)
- **Documents**: Invoices/Receipts with line items and customer data
- **LineItems**: Individual product entries within documents

### Navigation Structure

```
Root (_layout) → AuthProvider + ThemeProvider
├── (auth)/ → Login, Signup, SetupProfile
├── (tabs)/ → Dashboard, Inventory, Invoices, Settings
├── document/[id] → Document detail view & PDF generation
├── item/[id] → Item details
├── edit-item/[id] → Edit inventory item
├── create-invoice/receipt → Document creation forms
└── Settings screens → edit-profile, business-settings, invoice-settings, backup-restore
```

### Key Files

- `contexts/` — AuthContext (session, profile), ThemeContext (dark/light mode, colors)
- `hooks/` — useItems, useDocuments (real-time subscriptions via Supabase)
- `lib/supabase.ts` — Client config with AsyncStorage persistence
- `lib/pdfGenerator.ts` — PDF generation & Supabase storage upload
- `types/index.ts` — Central TypeScript definitions

## Critical Patterns

### 1. Theming (Don't hardcode colors)

All screens use `useTheme()` → `colors` object. Example:

```tsx
const { colors } = useTheme();
const styles = createStyles(colors);
// Always create stylesheet factory: const createStyles = (colors: any) => StyleSheet.create({...})
```

**Color tokens**: primary, primaryLight, primaryDark, background, card, text, textSecondary, border, error, success, warning, info, overlay

### 2. Authentication Flow

- Supabase handles auth (email/password)
- AuthProvider wraps app, manages session + profile in context
- After signup → `setup-profile` (required before access to tabs)
- After login → automatic redirect to `/(tabs)`
- Profile updates flow through `useAuth().updateProfile()`

### 3. Real-Time Data with Hooks

All data fetching uses custom hooks with Supabase subscriptions:

```tsx
const { items, loading, createItem, deleteItem } = useItems();
// Auto-syncs via postgres_changes channel
```

### 4. Image Handling

- Use `expo-image-picker` for file selection
- Convert to base64 via `FileSystem.readAsStringAsync(uri, { encoding: 'base64' })`
- Upload to Supabase Storage (`logos/`, `items/`, `receipts/`)
- Decode base64: `atob()` + `Uint8Array` conversion

### 5. Document Creation Pattern

Both invoices and receipts share same pattern:

```tsx
type LineItemInput = Omit<LineItem, "id" | "document_id" | "created_at">;
// Build lineItems array, call createDocument(docData, lineItems)
// createDocument handles both document + line_items insert
```

### 6. Styling Consistency

All screens follow this header pattern:

```tsx
<View style={styles.header}>
  <TouchableOpacity onPress={() => router.back()}>
    <Ionicons name="arrow-back" size={24} color={colors.text} />
  </TouchableOpacity>
  <Text style={styles.headerTitle}>Title</Text>
  <TouchableOpacity onPress={handleSave}>
    <Text style={styles.saveButtonText}>Save</Text>
  </TouchableOpacity>
</View>
```

Input components always wrap with icon + border:

```tsx
<View style={styles.inputContainer}>
  <Ionicons name="..." size={20} color={colors.textSecondary} style={styles.inputIcon} />
  <TextInput style={styles.input} ... />
</View>
```

### 7. Modal Screens

Use Expo Router presentation mode in `_layout.tsx`:

```tsx
<Stack.Screen name="create-invoice" options={{ presentation: "modal" }} />
```

## Development Workflow

### Adding a New Screen

1. Create file in appropriate folder (e.g., `/app/new-screen.tsx`)
2. Use `useTheme()` + `useAuth()` for context
3. Import `createStyles(colors)` at bottom
4. Register in `app/_layout.tsx`: `<Stack.Screen name="new-screen" ... />`
5. Keep layouts modal for overlays, full screen for navigation

### Modifying Existing Data

- Never call Supabase directly from components; use hooks
- Hook handles subscriptions; component re-renders automatically
- For new operations, extend the hook (e.g., `useItems.ts`)

### Form Patterns

- Always validate before API calls
- Use `Alert.alert()` for errors/success
- Disable buttons with `loading` state
- Show "Saving..." text during async operations

## Environment & Dependencies

- Expo SDK ~54 (check `package.json`)
- Supabase JS client (AsyncStorage for persistence)
- React Navigation, Expo Router for navigation
- Ionicons for all UI icons
- `date-fns` for date formatting

## Common Gotchas

1. **Image uploads**: Always use new Expo FileSystem API (`encoding: 'base64'` as string, not enum)
2. **Real-time subscriptions**: Unsubscribe in cleanup to avoid memory leaks
3. **Profile context**: Check `profile?.id` not `user?.id` for seller_id
4. **Modal navigation**: Use `presentation: 'modal'` in layout; back button must use `router.back()`
5. **Tax calculations**: Applied after discount: `tax = (subtotal - discount) * taxRate`

## Recent Completions

All major screens now implemented:

- ✅ Login/Signup/Setup flow
- ✅ Dashboard with refresh + stats
- ✅ Inventory CRUD with low-stock tracking
- ✅ Invoice/Receipt creation & detail views
- ✅ Settings (profile, business, invoice, backup)
- ✅ PDF generation (via pdfGenerator.ts)
