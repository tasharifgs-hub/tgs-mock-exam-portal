// Defines the shape of the context we want to provide for a Firestore security rule error.
export type SecurityRuleContext = {
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  // The data that was being sent with the request (for writes).
  requestResourceData?: any;
};

/**
 * A custom error class for Firestore permission-denied errors.
 * This class encapsulates rich contextual information about the failed operation,
 * which is invaluable for debugging security rules. When thrown in a Next.js
 * development environment, it will be caught by the error overlay,
 * presenting a clear and detailed explanation of what went wrong.
 */
export class FirestorePermissionError extends Error {
  public context: SecurityRuleContext;

  constructor(context: SecurityRuleContext) {
    // Construct a detailed, human-readable error message.
    const message = `
Firestore Security Rules Denied Request:
-----------------------------------------
  Operation: ${context.operation.toUpperCase()}
  Path: /${context.path}
  
  Request Data (for create/update operations):
  ${JSON.stringify(context.requestResourceData || 'No data sent.', null, 2)}
-----------------------------------------

  Common causes for this error include:
  1. The user is not authenticated.
  2. The security rule for this path does not allow this operation.
  3. The data being sent does not meet the validation criteria in the security rule.
  
  Check your 'firestore.rules' file to ensure the rules for this path and operation are correct.
    `;

    super(message);
    this.name = 'FirestorePermissionError';
    this.context = context;

    // This is necessary to make the custom error work correctly with modern JavaScript/TypeScript.
    Object.setPrototypeOf(this, FirestorePermissionError.prototype);
  }
}
