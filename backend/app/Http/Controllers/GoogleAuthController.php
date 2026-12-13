<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\InvalidStateException;

class GoogleAuthController extends Controller
{
    /**
     * Googleログイン画面へ移動
     */
    public function redirect()
    {
        return Socialite::driver('google')->redirect();
    }

    /**
     * Google認証後の処理
     */
    public function callback(Request $request)
    {
        // Googleログインがキャンセルされた場合
        if ($request->has('error')) {
            return response()->json([
                'message' => 'ログインがキャンセルされました'
            ], 400);
        }

        try {
            // Googleからユーザー情報を取得
            $googleUser = Socialite::driver('google')->user();

        } catch (InvalidStateException $e) {

            return response()->json([
                'message' => '認証の有効期限が切れました。再度ログインしてください'
            ], 400);

        } catch (\Exception $e) {

            return response()->json([
                'message' => 'Google認証に失敗しました'
            ], 502);
        }

        // Googleユーザー情報を取得
        $googleSub = $googleUser->getId();
        $email = $googleUser->getEmail();
        $name = $googleUser->getName();

        // 必要な情報とメール認証状態を確認
        if (
            !$googleSub ||
            !$email ||
            ($googleUser->getRaw()['email_verified'] ?? false) !== true
        ) {
            return response()->json([
                'message' => 'Googleアカウント情報を確認できませんでした'
            ], 403);
        }

        // Google固有IDで既存ユーザーを検索
        $user = User::where('google_sub', $googleSub)->first();

        // 初回ログインの場合
        if (!$user) {

            // 同一メールアドレスの既存アカウントを確認
            if (User::where('email', $email)->exists()) {
                return response()->json([
                    'message' => 'このメールアドレスは既に登録されています'
                ], 409);
            }

            // ユーザーを新規登録
            $user = new User();

            $user->google_sub = $googleSub;
            $user->name = mb_substr($name ?: 'ユーザー', 0, 255);
            $user->display_name = mb_substr($name ?: 'ユーザー', 0, 100);
            $user->email = $email;
            $user->password = null;
            $user->email_verified_at = now();

            $user->save();
        }

        // Laravelでログイン
        Auth::login($user);

        // セッションIDを再生成
        $request->session()->regenerate();

        // 品目一覧画面へ移動
        return redirect()->away(
            config('services.frontend.url')
            . '/plants/plants?tab=plants'
        );
    }

    /**
     * ログインユーザー情報取得
     */
    public function me(Request $request)
    {
        $user = $request->user();

        return response()->json([
            'id' => $user->id,
            'name' => $user->name,
            'display_name' => $user->display_name,
            'email' => $user->email,
        ]);
    }

    /**
     * ログアウト
     */
    public function logout(Request $request)
    {
        Auth::guard('web')->logout();

        // セッションを無効化
        $request->session()->invalidate();

        // CSRFトークンを再生成
        $request->session()->regenerateToken();

        return response()->json([
            'message' => 'ログアウトしました'
        ]);
    }
}