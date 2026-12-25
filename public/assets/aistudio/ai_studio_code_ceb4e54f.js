rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /voeux_noel/{docId} {
      allow read, create: if true;
    }
  }
}