const origin = window.location.origin + "/";

export const amplifyConfig = {
  Auth: {
    Cognito: {
      userPoolId: "us-east-1_fodNUDS5r",
      userPoolClientId: "6vs1nkre6dtk1rihtaq0c7rtmv",
      loginWith: {
        oauth: {
          domain: "us-east-1fodnuds5r.auth.us-east-1.amazoncognito.com",
          scopes: ["openid", "email", "profile"],
          redirectSignIn: [origin],
          redirectSignOut: [origin],
          responseType: "code",
          providers: ["Google"],
        },
      },
    },
  },
};

export const apiUrl =
  "https://fwr0guie1e.execute-api.us-east-1.amazonaws.com/prod";
export const graphqlUrl =
  "https://l727bkzutrfypng6sjcakhfwv4.appsync-api.us-east-1.amazonaws.com/graphql";

