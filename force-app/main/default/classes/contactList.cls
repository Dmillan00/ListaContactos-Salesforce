public with sharing class contactList {
   

    //Obtener contactos
     @AuraEnabled(cacheable=true)
    public static List<Contact> getContacts(String idAccounts){
        try {
           List<Contact> contactsId = [SELECT Name, Phone,Email,Title FROM contact WHERE AccountId = :idAccounts];
           return contactsId;
        } catch (Exception e) {
            throw new AuraHandledException(e.getMessage());
        }
    }

    //borrar contactos
    @AuraEnabled
    public static void deleteContact(string idContact){
        try {
            Contact c = [SELECT Id FROM Contact WHERE Id = :idContact LIMIT 1];
            delete c;
        } catch (Exception e) {
            throw new AuraHandledException(e.getMessage());
        }
    }
}