function doPost(e) {
  // Acceder a los datos enviados (asumiendo formato JSON)
  var data = JSON.parse(e.postData.contents);
  
  var urlArchivo = data.url;

  let idArchivo = extraerIdDeUrl(urlArchivo);
  usarVertexAiConServiceAccount(idArchivo);
  var mensaje = `Url recibido recibido: ${urlArchivo}`;

  // Responder al script de origen
  return ContentService.createTextOutput(mensaje)
    .setMimeType(ContentService.MimeType.TEXT);
}
/**
 * Configuración de la Cuenta de Servicio
 */
function getServiceAccountToken() {
  const service = OAuth2.createService('VertexAI_SA')
    .setTokenUrl('https://oauth2.googleapis.com/token')
    /*.setPrivateKey(SERVICE_ACCOUNT_JSON.private_key)
    .setIssuer(SERVICE_ACCOUNT_JSON.client_email)*/
    .setPrivateKey(PRIVATE_KEY)
    .setIssuer(CLIENT_EMAIL)
    .setPropertyStore(PropertiesService.getScriptProperties())
    .setScope('https://www.googleapis.com/auth/cloud-platform');

  if (service.hasAccess()) {
    return service.getAccessToken();
  } else {
    Logger.log('Error de acceso: ' + service.getLastError());
    return null;
  }
}





