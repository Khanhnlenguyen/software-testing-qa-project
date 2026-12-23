using MethodLibrary.Corrected;

namespace MethodLibrary.Tests;

/// <summary>Giao diện chung để cùng một bộ dữ liệu chạy trên cả bản gốc và bản sửa.</summary>
public interface ILibrary
{
    bool PrimeCheck(int num);
    bool IsLeapYear(int n);
    long BinToDec(string? sbin);
    string Triangle(int a, int b, int c);
    string SolveQuadratic(int a, int b, int c, out float x1, out float x2);
    double TinhTienDien(int chiSoCu, int chiSoMoi);
    long Sum(long s0, out long s);
    string HuyChuoi(string? s, int n, int p);
    string ThayThe(string? s1, string? s2, string? s3);
    int Largest(int[] a);
    bool IsSymmetry(int[] a, int n);
    void QuickSort(int[] list, int left, int right);
    int Max(int a, int b, int c);
}

/// <summary>MethodLibrary.dll của học phần, giữ nguyên không chỉnh sửa.</summary>
public sealed class OriginalLibrary : ILibrary
{
    private readonly MethodLibrary library = new();

    public bool PrimeCheck(int num) => library.primeCheck(num);
    public bool IsLeapYear(int n) => library.IsLeapYear(n);
    public long BinToDec(string? sbin) => library.BinToDec(sbin);
    public string Triangle(int a, int b, int c) => library.Triangle(a, b, c);
    public string SolveQuadratic(int a, int b, int c, out float x1, out float x2) =>
        library.SolveQuadratic(a, b, c, out x1, out x2);
    public double TinhTienDien(int chiSoCu, int chiSoMoi) => library.TinhTienDien(chiSoCu, chiSoMoi);
    public long Sum(long s0, out long s) => library.Sum(s0, out s);
    public string HuyChuoi(string? s, int n, int p) => library.HuyChuoi(s, n, p);
    public string ThayThe(string? s1, string? s2, string? s3) => library.ThayThe(s1, s2, s3);
    public int Largest(int[] a) => library.Largest(a);
    public bool IsSymmetry(int[] a, int n) => library.IsSymmetry(a, n);
    public void QuickSort(int[] list, int left, int right) => library.QuickSort(list, left, right);
    public int Max(int a, int b, int c) => library.Max(a, b, c);
}

/// <summary>Bản cài đặt lại đúng đặc tả.</summary>
public sealed class FixedLibrary : ILibrary
{
    private readonly CorrectedLibrary library = new();

    public bool PrimeCheck(int num) => library.primeCheck(num);
    public bool IsLeapYear(int n) => library.IsLeapYear(n);
    public long BinToDec(string? sbin) => library.BinToDec(sbin);
    public string Triangle(int a, int b, int c) => library.Triangle(a, b, c);
    public string SolveQuadratic(int a, int b, int c, out float x1, out float x2) =>
        library.SolveQuadratic(a, b, c, out x1, out x2);
    public double TinhTienDien(int chiSoCu, int chiSoMoi) => library.TinhTienDien(chiSoCu, chiSoMoi);
    public long Sum(long s0, out long s) => library.Sum(s0, out s);
    public string HuyChuoi(string? s, int n, int p) => library.HuyChuoi(s, n, p);
    public string ThayThe(string? s1, string? s2, string? s3) => library.ThayThe(s1, s2, s3);
    public int Largest(int[] a) => library.Largest(a);
    public bool IsSymmetry(int[] a, int n) => library.IsSymmetry(a, n);
    public void QuickSort(int[] list, int left, int right) => library.QuickSort(list, left, right);
    public int Max(int a, int b, int c) => library.Max(a, b, c);
}
