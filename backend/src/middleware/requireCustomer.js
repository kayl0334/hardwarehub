const supabase = require("../config/supabase");

function fail(res, status, code, message) {
  return res.status(status).json({
    success: false,
    error: { code, message },
  });
}

// CUSTOMER AUTHENTICATION
async function requireCustomer(req, res, next) {
  try {
    const token = req.headers.authorization
      ?.match(/^Bearer (.+)$/)?.[1];

    if (!token) {
      return fail(
        res,
        401,
        "UNAUTHORIZED",
        "Please log in first."
      );
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return fail(
        res,
        401,
        "INVALID_TOKEN",
        "Your session has expired."
      );
    }

    const { data: profile, error } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (error) throw error;

    if (profile?.role !== "customer") {
      return fail(
        res,
        403,
        "FORBIDDEN",
        "Only customers can access this feature."
      );
    }

    req.user = user;
    next();

  } catch (error) {
    console.error("Authentication error:", error.message);

    return fail(
      res,
      500,
      "AUTH_ERROR",
      "Unable to verify your account."
    );
  }
}

module.exports = requireCustomer;
