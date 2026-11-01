
# Doc

Ter um endpoint para criar um user e devolve um token. Usar o Crypto de [crypto.randomUUID] para gerar o token.
RFC-9457
Se pedido não autenticado:

    Header:
        401
        WWW-Authenticated: Bearer API_KEY

    Body (JSON):
        {
            "error": ,
            "message":
        }
