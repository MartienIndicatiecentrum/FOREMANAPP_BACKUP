# Workflow Navigator Guide

## Overview

The Workflow Navigator is a guided workflow system that allows users to manually perform all actions (filling forms, clicking buttons) while being automatically redirected between screens after completing each step.

## Features

- **Manual Actions**: Users perform all tasks manually (fill forms, click buttons)
- **Automatic Navigation**: System automatically redirects to the next relevant screen after each completed action
- **Visual Feedback**: Toggle component shows current step and next step
- **Toast Notifications**: User-friendly notifications when navigating between screens
- **localStorage State**: Workflow state persists across page refreshes

## How It Works

### Workflow Steps

1. **Foreman Page** (`/foreman`)
   - User fills in timesheet manually
   - Clicks "Opslaan" to submit
   - **Trigger**: `timesheet_submitted`
   - **Auto-navigates to**: Office page

2. **Office Page** (`/office`)
   - User manually approves timesheets
   - Clicks "Keur goed" button (single) or "Keur alles goed" (batch)
   - **Trigger**: `timesheet_approved`
   - **Result**: Shows "Workflow Compleet!" message

3. **Complete**
   - Workflow cycle complete
   - User can reset and start again

## Usage Instructions

### Step 1: Enable Workflow Navigator

1. Navigate to either Foreman or Office page
2. Look for the **"Workflow Navigator"** card (purple border)
3. Toggle the switch to **ON** (it will show "Actief" badge)
4. The current step and next step will be displayed

### Step 2: Start Workflow (Foreman Page)

1. Ensure Workflow Navigator is enabled
2. Fill in the timesheet form manually:
   - Select project and location
   - Add employee entries
   - Add machine usage (optional)
   - Add notes (optional)
3. Click **"Opslaan"** button
4. You'll see a toast notification: "Navigeren naar: Kantoor - Dagstaten goedkeuren"
5. After 1.5 seconds, you'll be automatically redirected to the Office page

### Step 3: Continue Workflow (Office Page)

1. You're now on the Office page
2. The Workflow Navigator shows you're at "Kantoor - Dagstaten goedkeuren"
3. Navigate to the "Dagstaten" tab
4. Review the submitted timesheets
5. Click **"Keur goed"** for a single timesheet, or **"Keur alles goed"** for batch approval
6. You'll see a toast notification: "🎉 Workflow Compleet! Alle stappen zijn doorlopen"

### Step 4: Reset (Optional)

1. Click the **"Reset"** button in the Workflow Navigator
2. The workflow will reset to the start (Foreman page)
3. You can start a new workflow cycle

## Technical Details

### Files Created/Modified

#### New Files
- `src/lib/workflow-navigator.ts` - Core navigation logic and state management
- `src/components/workflow/WorkflowNavigatorToggle.tsx` - UI toggle component

#### Modified Files
- `src/pages/Foreman.tsx` - Added toggle UI and trigger on form submission
- `src/pages/Office.tsx` - Added toggle UI
- `src/components/office/TimesheetOverview.tsx` - Added triggers on timesheet approval

### State Management

The workflow state is stored in `localStorage` with the key `workflow_navigator_state`:

```typescript
interface WorkflowNavigatorState {
  enabled: boolean;
  currentStep: 'foreman' | 'office' | 'complete';
  lastAction?: string;
  timestamp?: number;
}
```

### Navigation Triggers

- **Foreman → Office**: Triggered by `timesheet_submitted` action
- **Office → Complete**: Triggered by `timesheet_approved` action

### Key Functions

- `enableWorkflowNavigator()` - Enable the workflow navigator
- `disableWorkflowNavigator()` - Disable the workflow navigator
- `resetWorkflowNavigator()` - Reset to initial state
- `checkAutoNavigate(action, currentStep, navigate)` - Check if action triggers navigation
- `navigateToNextStep(currentStep, navigate)` - Navigate to next step
- `useWorkflowNavigator(currentStep)` - React hook for workflow integration

## Development Notes

### Adding New Steps

To add new steps to the workflow:

1. Update `WORKFLOW_STEPS` in `src/lib/workflow-navigator.ts`:

```typescript
export const WORKFLOW_STEPS = {
  foreman: {
    path: '/foreman',
    title: 'Voorman - Dagstaat invullen',
    nextStep: 'office',
    trigger: 'timesheet_submitted'
  },
  office: {
    path: '/office',
    title: 'Kantoor - Dagstaten goedkeuren',
    nextStep: 'newStep', // Change this
    trigger: 'timesheet_approved'
  },
  newStep: { // Add new step
    path: '/new-page',
    title: 'New Step - Description',
    nextStep: 'complete',
    trigger: 'new_action'
  },
  // ...
};
```

2. Add the WorkflowNavigatorToggle component to the new page
3. Call `checkAutoNavigate('new_action', 'newStep', navigate)` when the action completes

### Debugging

Enable console logging by checking the browser console:
- `🧭 Workflow Navigator ENABLED` - Navigator was enabled
- `🧭 Workflow Navigator DISABLED` - Navigator was disabled
- `🧭 Workflow Navigator RESET` - State was reset
- `🧭 Navigating: [from] → [to]` - Navigation triggered
- `🧭 Action "[action]" triggers navigation from [step]` - Action matched trigger

## Testing

### Manual Testing Steps

1. Open browser dev tools (F12)
2. Navigate to http://localhost:8086 (or your dev server port)
3. Login as a foreman user
4. Enable Workflow Navigator
5. Fill and submit a timesheet
6. Verify automatic navigation to Office page
7. Login as office user (or use test mode)
8. Approve timesheet
9. Verify "Workflow Compleet!" message
10. Reset and test again

### Test Scenarios

- ✅ Enable/disable toggle works
- ✅ Current step displayed correctly
- ✅ Next step displayed correctly
- ✅ Navigation occurs after timesheet submission
- ✅ Navigation occurs after timesheet approval (single)
- ✅ Navigation occurs after batch approval
- ✅ Toast notifications appear
- ✅ State persists across page refresh
- ✅ Reset button works
- ✅ Works with multiple users/sessions

## Troubleshooting

### Navigation Not Triggering

1. Check if Workflow Navigator is enabled (toggle should show "Actief")
2. Open browser console and look for `🧭` prefixed messages
3. Verify the correct action is being triggered
4. Check localStorage for `workflow_navigator_state` key

### State Not Persisting

1. Check browser localStorage (F12 → Application → localStorage)
2. Ensure `workflow_navigator_state` exists and has correct structure
3. Clear localStorage and try again

### Wrong Step Displayed

1. Click the "Reset" button
2. Refresh the page
3. Enable the navigator again
4. Start from the Foreman page

## Future Enhancements

Possible improvements for the future:

- Add progress bar showing all steps
- Add step history/breadcrumbs
- Add step skipping/jumping
- Add conditional workflows (different paths based on conditions)
- Add workflow templates (different workflows for different scenarios)
- Add workflow analytics (time spent per step, completion rates)
- Add workflow permissions (role-based step access)

## Support

For questions or issues:
1. Check the console logs for debug messages
2. Verify the workflow state in localStorage
3. Test with a fresh browser session (incognito mode)
4. Contact the development team
