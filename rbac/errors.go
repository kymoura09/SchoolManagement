package rbac

import "fmt"

// ErrorKind classifies a guard denial.
type ErrorKind int

const (
	KindNone ErrorKind = iota
	KindUnauthenticated
	KindNoUnit
	KindPermissionDenied
	KindScopeDenied
	KindModuleBlocked
	KindUnknownAction
)

type Error struct {
	Kind    ErrorKind
	Message string
}

func (e *Error) Error() string {
	if e.Message != "" {
		return e.Message
	}
	return e.DefaultMessage()
}

func (e *Error) DefaultMessage() string {
	switch e.Kind {
	case KindUnauthenticated:
		return "Anda harus masuk terlebih dahulu."
	case KindNoUnit:
		return "Unit sekolah aktif belum dipilih."
	case KindPermissionDenied:
		return "Anda tidak memiliki izin untuk aksi ini."
	case KindScopeDenied:
		return "Akses Anda di luar cakupan tugas (scope)."
	case KindModuleBlocked:
		return "Modul tidak aktif untuk jenjang atau kelas ini."
	case KindUnknownAction:
		return "Aksi tidak dikenal."
	default:
		return "Akses ditolak."
	}
}

func Errorf(kind ErrorKind, format string, args ...any) *Error {
	return &Error{Kind: kind, Message: fmt.Sprintf(format, args...)}
}

var (
	ErrUnauthenticated  = &Error{Kind: KindUnauthenticated}
	ErrNoUnit           = &Error{Kind: KindNoUnit}
	ErrPermissionDenied = &Error{Kind: KindPermissionDenied}
	ErrScopeDenied      = &Error{Kind: KindScopeDenied}
	ErrModuleBlocked    = &Error{Kind: KindModuleBlocked}
	ErrUnknownAction    = &Error{Kind: KindUnknownAction}
)
