const CLIENT_EMAIL = PropertiesService.getScriptProperties().getProperty("client_email");
const PRIVATE_KEY = PropertiesService.getScriptProperties().getProperty("private_key").replace(/\\n/g, '\n');;
const ID_DESTINATION_FOLDER = PropertiesService.getScriptProperties().getProperty("destination_folder");
const TEMPLATE = PropertiesService.getScriptProperties().getProperty("nuevo_template_id");

